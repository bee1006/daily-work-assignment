from __future__ import annotations

import base64
import csv
import io
import json
import os
import re
import sqlite3
import threading
import xml.etree.ElementTree as ET
import zipfile
from datetime import date, datetime, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

try:
    from openpyxl import load_workbook
except ImportError:
    load_workbook = None


ROOT = Path(__file__).resolve().parent
POLE_CSV = ROOT / "all.csv"
POLE_DB = ROOT / "pole-index.sqlite3"
_pole_index_lock = threading.Lock()
_pole_index = {"state": "idle", "count": 0, "error": ""}
ROSTER = [
    {"name": "魏沐翔", "attending": True, "noncritical": True, "supervisor": False},
    {"name": "張德忠", "attending": True, "noncritical": False, "supervisor": True},
    {"name": "吳貴立", "attending": True, "noncritical": False, "supervisor": True},
    {"name": "羅俊麟", "attending": True, "noncritical": False, "supervisor": True},
    {"name": "黃偉均", "attending": True, "noncritical": False, "supervisor": True},
    {"name": "吳東穎", "attending": True, "noncritical": False, "supervisor": True},
    {"name": "楊捷先", "attending": True, "noncritical": False, "supervisor": True},
    {"name": "陳宗偉", "attending": True, "noncritical": False, "supervisor": True},
    {"name": "余中仁", "attending": True, "noncritical": False, "supervisor": True},
]
HEADERS = {
    "date": "預定施工日期",
    "department": "部門別",
    "job_no": "施工號碼",
    "contractor": "施工者",
    "contract": "契約名稱",
    "crew": "工作班",
    "foreman": "領班及聯絡電話",
    "time": "施工時間",
    "description": "工作內容",
    "location": "施工地點",
}
CONTRACT_KEYWORDS = [
    "蘆竹區配電線路設備維護暨事故搶修工作",
    "龜山區配電線路設備維護暨事故搶修工作",
    "桃園區配電線路設備維護暨事故搶修工作",
    "八德區配電線路設備維護暨事故搶修工作",
    "乙工區配電線路設備維護暨事故搶修工作",
    "大園區配電線路設備維護暨事故搶修工作",
    "中壢區配電線路設備維護暨事故搶修工作",
    "觀音區配電線路設備維護暨事故搶修工作",
    "丁工區配電線路設備維護暨事故搶修工作",
    "變壓器現場停電檢測工作",
    "甲工區人手孔加固維護工作",
    "乙工區人手孔加固維護工作",
    "丙工區人手孔加固維護工作",
    "自動化開關設備檢點維護工作",
    "甲工區人手孔及配電場所設備檢點維護工作",
    "乙工區人手孔及配電場所設備檢點維護工作",
    "設備油漆及美化工作",
    "人手孔及配電場所防水維護",
    "電桿牌裝設暨桿上設備檢點維護工作",
]
INTERNAL_CREW_RE = re.compile(r"^(?:線路|巡修|自辦|本課|內部|檢驗|維護組|工務|設計|變電|活線|配電)")
INTERNAL_CONTRACTOR_RE = re.compile(r"^(?:線路課|維護組|巡修課|巡修股|設計課|工務段|檢驗|變電|自辦|台電)")
KNOWN_CONTRACTOR_RE = re.compile(r"(?:華陽|高峰|巨舜|統鑫|勤曜|泰昌|營豐|翔泰|工程|電氣|電器|企業|實業|公司|有限|營造|水電|科技|工業)")
GRID_FULL = re.compile(
    r"(?<![A-Z0-9])[A-Z]\s*\d{4}\s*[A-Z]{2}\s*\d{2}(?:\s*\d{2})?(?![A-Z0-9])",
    re.IGNORECASE,
)
GRID_TOKEN = re.compile(
    r"(?<![A-Z0-9])(?:[A-Z]\s*\d{4}\s*[A-Z]{2}\s*\d{2}(?:\s*\d{2})?|[A-Z]{2}\s*\d{2}(?:\s*\d{2})?)(?![A-Z0-9])",
    re.IGNORECASE,
)

# Taipower's grid IDs encode TWD67 TM2 meter positions. These sector origins
# follow the published open conversion algorithm; the last two digits identify
# a 10 m cell and the optional final two digits identify a 1 m cell.
GRID_BASELINES = {
    "S": (10000, 2894000), "Y": (275000, 2564000),
    "X": (275000, 2614000), "Z": (10000, 2675800),
}
TAIWAN_SECTORS = ("_ABC", "_DEF", "_GH_", "JKL_", "MNO_", "PQR_", "_TU_", "_VW")
_bottom = 2_800_000
for _row_index, _row in enumerate(TAIWAN_SECTORS):
    _south = _bottom - (_row_index + 1) * 50_000
    for _col_index, _letter in enumerate(_row):
        if _letter.isalpha():
            GRID_BASELINES[_letter] = (10_000 + (_col_index + 1) * 80_000, _south)


def decode_grid_code(code):
    """Return the center of a Taipower grid cell in TWD67 TM2 meters."""
    match = re.fullmatch(r"([A-HJ-Z])(\d{2})(\d{2})([A-H])([A-E])(\d)(\d)(?:(\d)(\d))?", code)
    if not match:
        return None
    sector, east_map, north_map, east_letter, north_letter, east_10, north_10, east_1, north_1 = match.groups()
    baseline = GRID_BASELINES.get(sector)
    if baseline is None:
        return None
    if sector == "Z":
        east_map = str(50 + (int(east_map) + 50) % 100)
    east = baseline[0] + 800 * int(east_map) + 100 * (ord(east_letter) - ord("A")) + 10 * int(east_10)
    north = baseline[1] + 500 * int(north_map) + 100 * (ord(north_letter) - ord("A")) + 10 * int(north_10)
    precision = 1 if east_1 is not None else 10
    if east_1 is not None:
        east += int(east_1)
        north += int(north_1)
    return {"x": east + precision / 2, "y": north + precision / 2, "crs": "TWD67 TM2", "precision": precision}


def normalize_grid_code(value):
    """Normalize whitespace (including zero-width spaces) inside Taipower IDs."""
    return re.sub(r"[\s\u200b\ufeff]+", "", str(value or "")).upper()


def _pole_index_is_current():
    try:
        return POLE_DB.is_file() and POLE_DB.stat().st_mtime >= POLE_CSV.stat().st_mtime
    except OSError:
        return False


def _build_pole_index():
    temporary = ROOT / "pole-index.sqlite3.tmp"
    try:
        if not POLE_CSV.is_file():
            _pole_index.update(state="missing", error="找不到網站資料夾中的 all.csv")
            return
        temporary.unlink(missing_ok=True)
        connection = sqlite3.connect(temporary)
        connection.execute("PRAGMA journal_mode=OFF")
        connection.execute("PRAGMA synchronous=OFF")
        connection.execute("CREATE TABLE poles (code TEXT PRIMARY KEY, pole TEXT, county TEXT, district TEXT, x REAL, y REAL)")
        with POLE_CSV.open("r", encoding="utf-8-sig", newline="") as handle:
            reader = csv.DictReader(handle)
            batch = []
            for row in reader:
                code = normalize_grid_code(row.get("圖號座標", ""))
                pole = str(row.get("桿號", "")).strip()
                if not code or not pole:
                    continue
                try:
                    x, y = float(row.get("TWD_97_X", "")), float(row.get("TWD_97_Y", ""))
                except (TypeError, ValueError):
                    continue
                batch.append((code, pole, str(row.get("縣市", "")).strip(), str(row.get("行政區", "")).strip(), x, y))
                if len(batch) >= 50000:
                    connection.executemany("INSERT OR IGNORE INTO poles VALUES (?, ?, ?, ?, ?, ?)", batch)
                    connection.commit()
                    _pole_index["count"] = connection.execute("SELECT COUNT(*) FROM poles").fetchone()[0]
                    batch.clear()
            if batch:
                connection.executemany("INSERT OR IGNORE INTO poles VALUES (?, ?, ?, ?, ?, ?)", batch)
            connection.execute("CREATE INDEX idx_poles_name ON poles(pole COLLATE NOCASE)")
            connection.execute("CREATE INDEX idx_poles_code ON poles(code COLLATE NOCASE)")
            connection.commit()
            count = connection.execute("SELECT COUNT(*) FROM poles").fetchone()[0]
        connection.close()
        os.replace(temporary, POLE_DB)
        _pole_index.update(state="ready", count=count, error="")
    except Exception as exc:
        try:
            connection.close()
        except Exception:
            pass
        temporary.unlink(missing_ok=True)
        _pole_index.update(state="error", error=str(exc))
    finally:
        _pole_index_lock.release()


def _ensure_pole_index():
    if _pole_index_is_current():
        if _pole_index["state"] != "ready":
            try:
                with sqlite3.connect(POLE_DB) as connection:
                    count = connection.execute("SELECT COUNT(*) FROM poles").fetchone()[0]
                _pole_index.update(state="ready", count=count, error="")
            except sqlite3.Error:
                pass
        return
    if not POLE_CSV.is_file():
        _pole_index.update(state="missing", error="找不到網站資料夾中的 all.csv")
        return
    if _pole_index_lock.acquire(blocking=False):
        _pole_index.update(state="building", count=0, error="")
        threading.Thread(target=_build_pole_index, daemon=True).start()


def add_grid_coordinates(jobs):
    """Decode all grid IDs; use the local CSV only to enrich pole metadata."""
    source = ROOT / "all.csv"
    wanted = {point["code"] for job in jobs for point in job["gridCodes"]}
    for job in jobs:
        for grid_code in job["gridCodes"]:
            decoded = decode_grid_code(grid_code["code"])
            if decoded:
                grid_code["gridCoordinate"] = decoded
    if not wanted or not source.is_file():
        return {"matched": 0, "decoded": sum(bool(decode_grid_code(code)) for code in wanted), "total": len(wanted), "available": source.is_file()}

    points = {}
    with source.open("r", encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        for row in reader:
            code = normalize_grid_code(row.get("圖號座標", ""))
            if code not in wanted or code in points:
                continue
            try:
                x, y = float(row["TWD_97_X"]), float(row["TWD_97_Y"])
            except (KeyError, TypeError, ValueError):
                continue
            points[code] = {
                "x": x,
                "y": y,
                "county": row.get("縣市", ""),
                "district": row.get("行政區", ""),
                "poleNo": row.get("桿號", ""),
            }
            if len(points) == len(wanted):
                break

    for job in jobs:
        for grid_code in job["gridCodes"]:
            coordinate = points.get(grid_code["code"])
            if coordinate:
                grid_code["coordinate"] = coordinate
    return {"matched": len(points), "decoded": sum(bool(decode_grid_code(code)) for code in wanted), "total": len(wanted), "available": True}


def extract_grid_codes(work_content, location):
    """Collect full Taipower grid IDs and expand linked short suffixes in location text."""
    found = []
    seen = set()

    def add(code, expanded=False):
        code = normalize_grid_code(code)
        if code not in seen:
            seen.add(code)
            found.append({"code": code, "expanded": expanded, "representative": not found})

    work_text = str(work_content or "")
    for match in GRID_FULL.finditer(work_text):
        add(match.group())

    location_text = str(location or "")
    last_grid_prefix = None
    for match in GRID_TOKEN.finditer(location_text):
        token = normalize_grid_code(match.group())
        if re.fullmatch(r"[A-Z]\d{4}[A-Z]{2}\d{2}(?:\d{2})?", token):
            add(token)
            last_grid_prefix = token[:5]
        elif last_grid_prefix:
            expanded = last_grid_prefix + token
            if re.fullmatch(r"[A-Z]\d{4}[A-Z]{2}\d{2}(?:\d{2})?", expanded):
                add(expanded, expanded=True)
    return found


def date_key(value):
    if value is None:
        return ""
    if isinstance(value, (date, datetime)):
        return value.strftime("%Y-%m-%d")
    text = str(value).strip().splitlines()[0]
    if re.fullmatch(r"\d{5}(?:\.\d+)?", text):
        serial = float(text)
        if 30000 <= serial <= 80000:
            return (date(1899, 12, 30) + timedelta(days=int(serial))).strftime("%Y-%m-%d")
    match = re.match(r"^(\d{2,4})[/-](\d{1,2})[/-](\d{1,2})(?:\s.*)?$", text)
    if not match:
        return text
    year, month, day = map(int, match.groups())
    if year < 1911:
        year += 1911
    return f"{year:04d}-{month:02d}-{day:02d}"


def _xml_local_name(tag):
    return tag.rsplit("}", 1)[-1] if "}" in tag else tag


def _extract_si_text(elem):
    parts = []
    for child in elem:
        local = _xml_local_name(child.tag)
        if local == "t":
            parts.append(child.text or "")
        elif local == "r":
            for sub in child:
                if _xml_local_name(sub.tag) == "t":
                    parts.append(sub.text or "")
    return "".join(parts)


def _col_ref_to_index(ref):
    match = re.match(r"([A-Za-z]+)", ref or "")
    if not match:
        return None
    col = 0
    for ch in match.group(1).upper():
        col = col * 26 + (ord(ch) - 64)
    return col - 1


def _read_xlsx_rows_stdlib(data: bytes):
    try:
        zf = zipfile.ZipFile(io.BytesIO(data))
    except zipfile.BadZipFile as exc:
        raise ValueError("無法解析此 Excel 檔案，請確認上傳的是有效的 .xlsx 或 .xlsm 檔案。") from exc

    with zf:
        names = zf.namelist()
        shared_strings = []
        shared_path = next((n for n in names if n.lower() == "xl/sharedstrings.xml"), None)
        if shared_path:
            root = ET.fromstring(zf.read(shared_path))
            for elem in root:
                if _xml_local_name(elem.tag) == "si":
                    shared_strings.append(_extract_si_text(elem))

        sheet_path = next((n for n in names if n.lower() == "xl/worksheets/sheet1.xml"), None)
        if not sheet_path:
            sheets = sorted(n for n in names if n.lower().startswith("xl/worksheets/sheet") and n.lower().endswith(".xml"))
            if not sheets:
                raise ValueError("Excel 檔案內找不到工作表資料。")
            sheet_path = sheets[0]

        sheet_root = ET.fromstring(zf.read(sheet_path))
        rows = []
        for row_elem in sheet_root.iter():
            if _xml_local_name(row_elem.tag) != "row":
                continue
            row_vals = []
            next_col = 0
            for cell in row_elem:
                if _xml_local_name(cell.tag) != "c":
                    continue
                col_idx = _col_ref_to_index(cell.attrib.get("r", ""))
                if col_idx is None:
                    col_idx = next_col
                next_col = col_idx + 1
                while len(row_vals) <= col_idx:
                    row_vals.append("")

                cell_type = cell.attrib.get("t", "")
                val = ""
                if cell_type == "inlineStr":
                    is_elem = next((c for c in cell if _xml_local_name(c.tag) == "is"), None)
                    if is_elem is not None:
                        val = _extract_si_text(is_elem)
                else:
                    v_elem = next((c for c in cell if _xml_local_name(c.tag) == "v"), None)
                    raw_v = v_elem.text if (v_elem is not None and v_elem.text is not None) else ""
                    if cell_type == "s" and raw_v != "":
                        idx = int(raw_v)
                        val = shared_strings[idx] if 0 <= idx < len(shared_strings) else ""
                    else:
                        val = raw_v
                row_vals[col_idx] = val
            rows.append(row_vals)
        return rows


def extract_foreman_name(raw_value):
    text = str(raw_value or "").strip()
    if not text:
        return ""
    cleaned = re.sub(r"[A-Za-z0-9+\-()（）\[\]【】:：/／,，;；.。*#]+", " ", text)
    return "".join(cleaned.split())


def disambiguate_jobs_by_foreman(jobs):
    """同一日、同一契約、同一工作班若出現多位不同班長，自動於工作班後方加上（班長）拆成獨立工作組。"""
    if not isinstance(jobs, list) or not jobs:
        return jobs
    buckets = {}
    for job in jobs:
        if not isinstance(job, dict) or job.get("preCreated"):
            continue
        crew = str(job.get("crew") or "").strip()
        if not crew:
            continue
        bkey = (str(job.get("date") or "").strip(), str(job.get("contract") or "").strip(), crew)
        foreman = extract_foreman_name(job.get("foreman") or job.get("foremanRaw") or "")
        entry = buckets.setdefault(bkey, {"foremen": set(), "jobs": []})
        if foreman:
            entry["foremen"].add(foreman)
        entry["jobs"].append((job, foreman))

    for (_, _, crew), entry in buckets.items():
        if len(entry["foremen"]) < 2:
            continue
        for job, foreman in entry["jobs"]:
            if not foreman:
                continue
            suffix = f"（{foreman}）"
            if not crew.endswith(suffix):
                job.setdefault("originalCrew", crew)
                job["crew"] = f"{crew}{suffix}"
                job["splitByForeman"] = True
    return jobs


def extract_work_summary(description):
    first_line = next((line.strip() for line in str(description or "").splitlines() if line.strip()), "")
    if not first_line:
        return ""
    cleaned = re.sub(r"[.,，。;；:：\s（(]*(?:施工)?地點\s*[:：].*$", "", first_line)
    cleaned = re.sub(r"\s*[:：]?\s*[（(]\s*(?:(?:施工)?地點\s*[:：]?|[^)）]*(?:[A-Z]\d{4}[A-Z]{2}\d{2}|#\d+|幹|分線)).*$", "", cleaned)
    cleaned = re.sub(r"[\s.:：,，;；]+$", "", cleaned).strip()
    return cleaned or first_line


def validate_contractor_row(work_date, department, contractor, contract, crew):
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", work_date or ""):
        return False, f"預定施工日期「{work_date or '空白'}」格式無效"
    if not crew:
        return False, "工作班為空白"
    if INTERNAL_CREW_RE.match(crew):
        return False, f"工作班「{crew}」為內部班別（非承攬商）"
    if not contractor:
        return False, "施工者為空白"
    if INTERNAL_CONTRACTOR_RE.match(contractor):
        slash_parts = [p.strip() for p in re.split(r"[/／]", contractor) if p.strip()]
        has_partner = len(slash_parts) > 1 and any(not INTERNAL_CONTRACTOR_RE.match(p) for p in slash_parts[1:])
        if not has_partner and not KNOWN_CONTRACTOR_RE.search(contractor):
            return False, f"施工者「{contractor}」為內部單位（非承攬商）"
    if not contract or contract in ("無", "自辦") or not any(kw in contract for kw in CONTRACT_KEYWORDS):
        return False, f"契約名稱「{contract or '空白'}」不屬於承攬商維護契約"
    return True, ""


def parse_excel_with_cleaning(payload):
    data = base64.b64decode(payload)
    if load_workbook is not None:
        workbook = load_workbook(filename=io.BytesIO(data), read_only=True, data_only=True)
        sheet = workbook.active
        all_rows = [list(r) for r in sheet.iter_rows(values_only=True)]
    else:
        all_rows = _read_xlsx_rows_stdlib(data)

    header_row_idx = None
    headers = []
    for idx, row in enumerate(all_rows[:15]):
        values = [str(value).strip() if value is not None else "" for value in row]
        if HEADERS["date"] in values and HEADERS["crew"] in values:
            header_row_idx, headers = idx, values
            break
    if header_row_idx is None:
        raise ValueError("找不到「預定施工日期」與「工作班」欄位，請確認上傳的是台電施工資料匯出檔。")
    indexes = {key: headers.index(label) for key, label in HEADERS.items() if label in headers}
    if "foreman" not in indexes:
        fallback_idx = next((i for i, h in enumerate(headers) if "領班" in h), None)
        if fallback_idx is not None:
            indexes["foreman"] = fallback_idx

    jobs = []
    excluded_rows = []
    seen_jobs = set()
    for offset, row in enumerate(all_rows[header_row_idx + 1:], start=header_row_idx + 2):
        get = lambda key: row[indexes[key]] if key in indexes and indexes[key] < len(row) else None
        raw_date = get("date")
        work_date = date_key(raw_date)
        department = str(get("department") or "").replace("\n", " ").strip()
        job_no = str(get("job_no") or "").strip()
        contractor = str(get("contractor") or "").replace("\n", " ").strip()
        contract = str(get("contract") or "").replace("\n", " ").strip()
        crew = str(get("crew") or "").replace("\n", " ").strip()
        raw_foreman = str(get("foreman") or "").strip()
        time_str = str(get("time") or "").replace("\n", "–").strip()
        description = str(get("description") or "").strip()
        location = str(get("location") or "").strip()

        if not any([work_date, crew, contractor, contract, description, location, job_no]):
            continue

        is_valid, reason = validate_contractor_row(work_date, department, contractor, contract, crew)
        if not is_valid:
            excluded_rows.append({
                "rowNumber": offset,
                "date": work_date or str(raw_date or ""),
                "contractor": contractor,
                "crew": crew,
                "contract": contract,
                "reason": reason,
            })
            continue

        dedup_key = (work_date, job_no, contract, crew, time_str, description, location)
        if dedup_key in seen_jobs:
            excluded_rows.append({
                "rowNumber": offset,
                "date": work_date,
                "contractor": contractor,
                "crew": crew,
                "contract": contract,
                "reason": "與同檔案前述施工案件完全重複（已自動去重）",
            })
            continue
        seen_jobs.add(dedup_key)

        work_summary = extract_work_summary(description)
        jobs.append({
            "date": work_date,
            "department": department,
            "jobNo": job_no,
            "contractor": contractor,
            "contract": contract,
            "crew": crew,
            "foreman": extract_foreman_name(raw_foreman),
            "foremanRaw": raw_foreman,
            "time": time_str,
            "description": description,
            "workSummary": work_summary,
            "location": location,
            "gridCodes": extract_grid_codes(description, location),
        })

    disambiguate_jobs_by_foreman(jobs)

    cleaning = {
        "totalRows": len(jobs) + len(excluded_rows),
        "keptCount": len(jobs),
        "excludedCount": len(excluded_rows),
        "excludedRows": excluded_rows,
    }
    return jobs, cleaning


def read_excel(payload):
    jobs, _ = parse_excel_with_cleaning(payload)
    return jobs


class Handler(BaseHTTPRequestHandler):
    def _send(self, status, body, content_type="application/json; charset=utf-8"):
        encoded = body if isinstance(body, bytes) else body.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(encoded)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(encoded)

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        if path == "/":
            return self._send(200, (ROOT / "attendance.html").read_bytes(), "text/html; charset=utf-8")
        if path == "/index.html":
            return self._send(200, (ROOT / "index.html").read_bytes(), "text/html; charset=utf-8")
        if path == "/coordinates.html":
            return self._send(200, (ROOT / "coordinates.html").read_bytes(), "text/html; charset=utf-8")
        if path == "/attendance.html":
            return self._send(200, (ROOT / "attendance.html").read_bytes(), "text/html; charset=utf-8")
        if path == "/daily.html":
            return self._send(200, (ROOT / "daily.html").read_bytes(), "text/html; charset=utf-8")
        if path == "/upload.html":
            return self._send(200, (ROOT / "upload.html").read_bytes(), "text/html; charset=utf-8")
        if path == "/tools.html":
            return self._send(200, (ROOT / "tools.html").read_bytes(), "text/html; charset=utf-8")
        if path == "/version.js":
            return self._send(200, (ROOT / "version.js").read_bytes(), "text/javascript; charset=utf-8")
        if path == "/brand-icon.svg":
            return self._send(200, (ROOT / "brand-icon.svg").read_bytes(), "image/svg+xml; charset=utf-8")
        if path in ("/apple-touch-icon.png", "/apple-touch-icon-precomposed.png"):
            return self._send(200, (ROOT / "apple-touch-icon.png").read_bytes(), "image/png")
        if path == "/icon-192.png":
            return self._send(200, (ROOT / "icon-192.png").read_bytes(), "image/png")
        if path == "/icon-512.png":
            return self._send(200, (ROOT / "icon-512.png").read_bytes(), "image/png")
        if path == "/manifest.webmanifest":
            return self._send(200, (ROOT / "manifest.webmanifest").read_bytes(), "application/manifest+json; charset=utf-8")
        if path == "/supabase-config.js":
            config = ROOT / "supabase-config.js"
            if not config.is_file():
                return self._send(404, "// Supabase local configuration is not installed.", "text/javascript; charset=utf-8")
            return self._send(200, config.read_bytes(), "text/javascript; charset=utf-8")
        if path == "/api/roster":
            return self._send(200, json.dumps(ROSTER, ensure_ascii=False))
        if path == "/api/poles/code":
            query = normalize_grid_code(parse_qs(parsed.query).get("code", [""])[0])
            if not query or not _pole_index_is_current():
                return self._send(200, json.dumps({"state": "not_ready", "pole": None}, ensure_ascii=False))
            try:
                with sqlite3.connect(POLE_DB, timeout=10) as connection:
                    connection.row_factory = sqlite3.Row
                    row = connection.execute(
                        "SELECT code, pole, county, district, x, y FROM poles WHERE code = ? LIMIT 1",
                        (query,),
                    ).fetchone()
                return self._send(200, json.dumps({"state": "ready", "pole": dict(row) if row else None}, ensure_ascii=False))
            except sqlite3.Error as exc:
                return self._send(500, json.dumps({"error": str(exc)}, ensure_ascii=False))
        if path in ("/api/poles", "/api/poles/status"):
            _ensure_pole_index()
            if path.endswith("/status"):
                return self._send(200, json.dumps(_pole_index, ensure_ascii=False))
            if _pole_index["state"] == "building":
                return self._send(202, json.dumps(_pole_index, ensure_ascii=False))
            if _pole_index["state"] != "ready":
                status = 404 if _pole_index["state"] == "missing" else 500
                return self._send(status, json.dumps({"state": _pole_index["state"], "error": _pole_index["error"]}, ensure_ascii=False))
            query = parse_qs(parsed.query).get("q", [""])[0].strip()
            if len(query) < 2:
                return self._send(200, "[]")
            escaped = query.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"
            try:
                with sqlite3.connect(POLE_DB, timeout=10) as connection:
                    connection.row_factory = sqlite3.Row
                    rows = connection.execute(
                        "SELECT code, pole, county, district, x, y FROM poles WHERE pole LIKE ? ESCAPE '\\' OR code LIKE ? ESCAPE '\\' ORDER BY pole LIMIT 25",
                        (escaped, escaped),
                    ).fetchall()
                result = [dict(row) for row in rows]
                return self._send(200, json.dumps(result, ensure_ascii=False))
            except sqlite3.Error as exc:
                return self._send(500, json.dumps({"error": str(exc)}, ensure_ascii=False))
        self._send(404, json.dumps({"error": "找不到頁面"}, ensure_ascii=False))

    def do_POST(self):
        if urlparse(self.path).path != "/api/parse":
            return self._send(404, json.dumps({"error": "找不到 API"}, ensure_ascii=False))
        try:
            length = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(length))
            jobs, cleaning = parse_excel_with_cleaning(body.get("file", ""))
            coordinate_summary = add_grid_coordinates(jobs)
            self._send(200, json.dumps({"jobs": jobs, "coordinates": coordinate_summary, "cleaning": cleaning}, ensure_ascii=False))
        except Exception as exc:
            self._send(400, json.dumps({"error": str(exc)}, ensure_ascii=False))

    def log_message(self, *_args):
        pass


if __name__ == "__main__":
    host = os.environ.get("HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", "8000"))
    server = ThreadingHTTPServer((host, port), Handler)
    print(f"自動派工雛形已啟動：http://{host}:{port}")
    print(f"同一區域網路的裝置請使用 Mac mini IP，例如：http://192.168.0.134:{port}/")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n伺服器已停止")
