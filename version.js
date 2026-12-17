// 全站統一版本管理、Microsoft/Email 登入、RBAC 權限與 Supabase 團隊雲端同步核心
(function () {
  window.APP_VERSION = "V3.8.1";
  const ADMIN_EMAIL = "u971503@taipower.com.tw";
  const ADMIN_EMAILS = ["u971503@taipower.com.tw", "bee1006@gmail.com"];
  const GUEST_EMAIL = "guest@taipower.local";
  const DEFAULT_INIT_PASSWORD = "123456";

  function normalizeAuthEmail(input) {
    const raw = String(input || "").trim().toLowerCase();
    if (!raw) return "";
    return raw.includes("@") ? raw : `${raw}@taipower.local`;
  }

  function formatUserDisplay(email) {
    const lower = String(email || "").trim().toLowerCase();
    if (!lower) return "";
    if (lower === GUEST_EMAIL) return "guest（助理專用）";
    if (lower.endsWith("@taipower.local")) return lower.slice(0, -"@taipower.local".length);
    return email;
  }
  const CONTRACT_ORDER = [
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
    "電桿牌裝設暨桿上設備檢點維護工作"
  ];

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const rocDate = d => {
    if (!d || !d.includes("-")) return d || "";
    const [y, m, day] = d.split("-").map(Number);
    return `${y - 1911}/${String(m).padStart(2, "0")}/${String(day).padStart(2, "0")}`;
  };
  const contractRank = name => {
    const idx = CONTRACT_ORDER.findIndex(k => String(name || "").includes(k));
    return idx < 0 ? CONTRACT_ORDER.length : idx;
  };
  const workCategory = name => {
    const rank = contractRank(name);
    return rank < 10 ? "A" : rank < 13 ? "B" : "C";
  };

  const STANDARD_ZONE_DEFS = [
    { key: "桃園區配電線路設備維護暨事故搶修工作", label: "市巡(桃園)", defaultContract: "115年度桃園區配電線路設備維護暨事故搶修工作", bClass: false, presets: ["低壓停電", "變壓器更換", "高壓停電", "線路遷移", "開關更換", "新建工程", "搶修修復", "樹竹修剪"] },
    { key: "蘆竹區配電線路設備維護暨事故搶修工作", label: "市巡(蘆竹)", defaultContract: "115年度蘆竹區配電線路設備維護暨事故搶修工作", bClass: false, presets: ["低壓停電", "變壓器更換", "高壓停電", "線路遷移", "開關更換", "新建工程", "搶修修復", "樹竹修剪"] },
    { key: "龜山區配電線路設備維護暨事故搶修工作", label: "市巡(龜山)", defaultContract: "115年度龜山區配電線路設備維護暨事故搶修工作", bClass: false, presets: ["低壓停電", "變壓器更換", "高壓停電", "線路遷移", "開關更換", "新建工程", "搶修修復", "樹竹修剪"] },
    { key: "八德區配電線路設備維護暨事故搶修工作", label: "市巡(八德)", defaultContract: "115年度八德區配電線路設備維護暨事故搶修工作", bClass: false, presets: ["低壓停電", "變壓器更換", "高壓停電", "線路遷移", "開關更換", "新建工程", "搶修修復", "樹竹修剪"] },
    { key: "乙工區配電線路設備維護暨事故搶修工作", label: "東巡(乙工區)", defaultContract: "115年度乙工區配電線路設備維護暨事故搶修工作", bClass: false, presets: ["低壓停電", "變壓器更換", "高壓停電", "線路遷移", "開關更換", "新建工程", "搶修修復", "樹竹修剪"] },
    { key: "大園區配電線路設備維護暨事故搶修工作", label: "西巡(大園)", defaultContract: "115年度大園區配電線路設備維護暨事故搶修工作", bClass: false, presets: ["低壓停電", "變壓器更換", "高壓停電", "線路遷移", "開關更換", "新建工程", "搶修修復", "樹竹修剪"] },
    { key: "中壢區配電線路設備維護暨事故搶修工作", label: "西巡(中壢)", defaultContract: "115年度中壢區配電線路設備維護暨事故搶修工作", bClass: false, presets: ["低壓停電", "變壓器更換", "高壓停電", "線路遷移", "開關更換", "新建工程", "搶修修復", "樹竹修剪"] },
    { key: "觀音區配電線路設備維護暨事故搶修工作", label: "西巡(觀音)", defaultContract: "115年度觀音區配電線路設備維護暨事故搶修工作", bClass: false, presets: ["低壓停電", "變壓器更換", "高壓停電", "線路遷移", "開關更換", "新建工程", "搶修修復", "樹竹修剪"] },
    { key: "丁工區配電線路設備維護暨事故搶修工作", label: "南巡(丁工區)", defaultContract: "115年度丁工區配電線路設備維護暨事故搶修工作", bClass: false, presets: ["低壓停電", "變壓器更換", "高壓停電", "線路遷移", "開關更換", "新建工程", "搶修修復", "樹竹修剪"] },
    { key: "變壓器現場停電檢測工作", label: "變壓器檢測", defaultContract: "115年度變壓器現場停電檢測工作", bClass: false, presets: ["變壓器現場停電檢測", "低壓停電", "紅外線複測"] },
    { key: "甲工區人手孔加固維護工作", label: "甲(加固)", defaultContract: "115年度甲工區人手孔加固維護工作", bClass: true, presets: ["人手孔加固", "人手孔蓋周邊整修加固", "人手孔蓋降埋", "人手孔蓋提升", "埋引流管"] },
    { key: "乙工區人手孔加固維護工作", label: "乙(加固)", defaultContract: "115年度乙工區人手孔加固維護工作", bClass: true, presets: ["人手孔加固", "人手孔蓋周邊整修加固", "人手孔蓋降埋", "人手孔蓋提升", "埋引流管"] },
    { key: "丙工區人手孔加固維護工作", label: "丙(加固)", defaultContract: "115年度丙工區人手孔加固維護工作", bClass: true, presets: ["人手孔加固", "人手孔蓋周邊整修加固", "人手孔蓋降埋", "人手孔蓋提升", "埋引流管"] },
    { key: "自動化開關設備檢點維護工作", label: "自動化開關設備檢點", defaultContract: "115年度自動化開關設備檢點維護工作", bClass: false, presets: ["配電線路自動化開關設備檢點維護", "FTU檢點測試", "開關控制器維護"] },
    { key: "甲工區人手孔及配電場所設備檢點維護工作", label: "人手孔檢點(甲)", defaultContract: "115年度甲工區人手孔及配電場所設備檢點維護工作", bClass: false, presets: ["人手孔檢點.紅外線攝影分析.DAMS輸入", "人手孔檢點.標示牌檢點.平整度量測", "人手孔清淤", "配電室檢點"] },
    { key: "乙工區人手孔及配電場所設備檢點維護工作", label: "人手孔檢點(乙)", defaultContract: "115年度乙工區人手孔及配電場所設備檢點維護工作", bClass: false, presets: ["人手孔檢點.紅外線攝影分析.DAMS輸入", "人手孔檢點.標示牌檢點.平整度量測", "人手孔清淤", "配電室檢點"] },
    { key: "設備油漆及美化工作", label: "油漆美化工程", defaultContract: "115年度設備油漆及美化工作", bClass: false, presets: ["電桿油漆", "亭置式變壓器油漆美化", "開關箱油漆美化"] },
    { key: "人手孔及配電場所防水維護", label: "防水維護作業", defaultContract: "115年度人手孔及配電場所防水維護", bClass: false, presets: ["配電場所維護(防水白蟻)", "配電場所維護(清理)", "配電場所維護(圍籬)", "人手孔防水止漏"] },
    { key: "電桿牌裝設暨桿上設備檢點維護工作", label: "桿上設備點檢", defaultContract: "115年度電桿牌裝設暨桿上設備檢點維護工作", bClass: false, presets: ["桿上設備檢點.紅外線攝影分析.DAMS輸入", "電桿牌裝設", "紅外線異常複查"] }
  ];

  const TAIWAN_GRID_BASELINES = { S: [10000, 2894000], Y: [275000, 2564000], X: [275000, 2614000], Z: [10000, 2675800] };
  ["_ABC", "_DEF", "_GH_", "JKL_", "MNO_", "PQR_", "_TU_", "_VW"].forEach((row, rIdx) => {
    [...row].forEach((ch, cIdx) => {
      if (/[A-Z]/.test(ch)) TAIWAN_GRID_BASELINES[ch] = [10000 + (cIdx + 1) * 80000, 2800000 - (rIdx + 1) * 50000];
    });
  });

  function decodeGridCode(rawCode) {
    const code = String(rawCode || "").replace(/[\s\u200b\ufeff]+/g, "").toUpperCase();
    const m = code.match(/^([A-HJ-Z])(\d{2})(\d{2})([A-H])([A-E])(\d)(\d)(?:(\d)(\d))?$/);
    if (!m) return null;
    let [, sector, eastMap, northMap, eastLetter, northLetter, east10, north10, east1, north1] = m;
    const base = TAIWAN_GRID_BASELINES[sector];
    if (!base) return null;
    if (sector === "Z") eastMap = String(50 + (Number(eastMap) + 50) % 100);
    let east = base[0] + 800 * Number(eastMap) + 100 * (eastLetter.charCodeAt(0) - 65) + 10 * Number(east10);
    let north = base[1] + 500 * Number(northMap) + 100 * (northLetter.charCodeAt(0) - 65) + 10 * Number(north10);
    const precision = east1 !== undefined ? 1 : 10;
    if (east1 !== undefined) {
      east += Number(east1);
      north += Number(north1);
    }
    return { x: east + precision / 2, y: north + precision / 2, crs: "TWD67 TM2", precision };
  }

  function extractAndDecodeGridCodes(workContent, location) {
    const found = [];
    const seen = new Set();
    const norm = v => String(v || "").replace(/[\s\u200b\ufeff]+/g, "").toUpperCase();
    const add = (rawCode, expanded = false) => {
      const code = norm(rawCode);
      if (!code || seen.has(code)) return;
      seen.add(code);
      const decoded = decodeGridCode(code);
      const item = { code, expanded: !!expanded, representative: found.length === 0 };
      if (decoded) item.gridCoordinate = decoded;
      found.push(item);
    };

    const fullRe = /(?<![A-Z0-9])[A-Z]\s*\d{4}\s*[A-Z]{2}\s*\d{2}(?:\s*\d{2})?(?![A-Z0-9])/gi;
    for (const m of String(workContent || "").matchAll(fullRe)) add(m[0], false);

    const tokRe = /(?<![A-Z0-9])(?:[A-Z]\s*\d{4}\s*[A-Z]{2}\s*\d{2}(?:\s*\d{2})?|[A-Z]{2}\s*\d{2}(?:\s*\d{2})?)(?![A-Z0-9])/gi;
    let lastPrefix = null;
    for (const m of String(location || "").matchAll(tokRe)) {
      const token = norm(m[0]);
      if (/^[A-Z]\d{4}[A-Z]{2}\d{2}(?:\d{2})?$/.test(token)) {
        add(token, false);
        lastPrefix = token.slice(0, 5);
      } else if (lastPrefix) {
        const expanded = lastPrefix + token;
        if (/^[A-Z]\d{4}[A-Z]{2}\d{2}(?:\d{2})?$/.test(expanded)) add(expanded, true);
      }
    }
    return found;
  }

  function cleanWorkSummary(rawText) {
    const firstLine = String(rawText || "").split(/\r?\n/).map(s => s.trim()).find(Boolean) || "";
    if (!firstLine) return "";
    let cleaned = firstLine.replace(/[.,，。;；:：\s（(]*(?:施工)?地點\s*[:：].*$/u, "");
    cleaned = cleaned.replace(/\s*[:：]?\s*[（(]\s*(?:(?:施工)?地點\s*[:：]?|[^)）]*(?:[A-Z]\d{4}[A-Z]{2}\d{2}|#\d+|幹|分線)).*$/u, "");
    cleaned = cleaned.replace(/[\s.:：,，;；]+$/u, "").trim();
    return cleaned || firstLine;
  }

  function cleanForemanName(rawValue) {
    const text = String(rawValue || "").trim();
    if (!text) return "";
    return text
      .replace(/[A-Za-z0-9+\-()（）\[\]【】:：/／,，;；.。*#\s]+/g, "")
      .trim();
  }

  function disambiguateJobsByForeman(jobs) {
    if (!Array.isArray(jobs) || !jobs.length) return [];
    const out = jobs.map(j => (j && typeof j === "object" ? { ...j } : j));
    const buckets = new Map();
    for (const job of out) {
      if (!job || typeof job !== "object" || job.preCreated) continue;
      const crew = String(job.crew || "").trim();
      if (!crew) continue;
      const bkey = `${String(job.date || "").trim()}|||${String(job.contract || "").trim()}|||${crew}`;
      const foreman = cleanForemanName(job.foreman || job.foremanRaw || "");
      let entry = buckets.get(bkey);
      if (!entry) {
        entry = { crew, foremen: new Set(), items: [] };
        buckets.set(bkey, entry);
      }
      if (foreman) entry.foremen.add(foreman);
      entry.items.push({ job, foreman });
    }
    for (const entry of buckets.values()) {
      if (entry.foremen.size < 2) continue;
      for (const { job, foreman } of entry.items) {
        if (!foreman) continue;
        const suffix = `（${foreman}）`;
        if (!entry.crew.endsWith(suffix)) {
          if (!job.originalCrew) job.originalCrew = entry.crew;
          job.crew = `${entry.crew}${suffix}`;
          job.splitByForeman = true;
        }
      }
    }
    return out;
  }

  function matchZoneKey(contract) {
    const raw = String(contract || "").trim();
    const found = STANDARD_ZONE_DEFS.find(z => raw.includes(z.key));
    return found ? found.key : raw;
  }

  function normalizeCrewVariants(crewName) {
    const raw = String(crewName || "").trim();
    if (!raw || /^預建班-\d+$/u.test(raw)) return [];
    const base = raw.replace(/[()（）\[\]【】\s\-_]/g, "").replace(/(?:班|組)$/u, "").toLowerCase();
    const noCode = base.replace(/^(?:ct|[wt])\d+/i, "");
    return [...new Set([base, noCode].filter(Boolean))];
  }

  function buildJobSignature(j) {
    if (!j || typeof j !== "object") return "";
    return [
      String(j.jobNo || "").trim(),
      String(j.contract || "").trim(),
      String(j.crew || "").trim(),
      String(j.time || "").trim(),
      String(j.description || j.workSummary || "").trim(),
      String(j.location || "").trim(),
      j.preCreated ? "pre" : "raw"
    ].join("|||");
  }

  function buildJobLooseSignature(j) {
    if (!j || typeof j !== "object") return "";
    return [
      String(j.contract || "").trim(),
      String(j.crew || "").trim(),
      String(j.description || j.workSummary || "").trim(),
      String(j.location || "").trim()
    ].join("|||");
  }

  function recomputeCoordinatesSummary(jobs, prevCoords) {
    const codeMap = new Map();
    for (const job of (Array.isArray(jobs) ? jobs : [])) {
      for (const gc of (Array.isArray(job?.gridCodes) ? job.gridCodes : [])) {
        const code = String(gc?.code || "").trim();
        if (!code) continue;
        const prev = codeMap.get(code) || { decoded: false, matched: false };
        if (gc.gridCoordinate || gc.coordinate) prev.decoded = true;
        if (gc.coordinate || gc.pole) prev.matched = true;
        codeMap.set(code, prev);
      }
    }
    let decoded = 0;
    let matched = 0;
    for (const info of codeMap.values()) {
      if (info.decoded) decoded++;
      if (info.matched) matched++;
    }
    return {
      matched,
      decoded,
      total: codeMap.size,
      available: Boolean(prevCoords?.available)
    };
  }

  function mergePreCreatedWithRaw({ rawJobs, dispJobs, assignments, manualAssignments, workNotes } = {}) {
    const rawList = Array.isArray(rawJobs) ? rawJobs : [];
    const dispList = Array.isArray(dispJobs) ? dispJobs : [];
    const rawFormal = rawList.filter(j => j && !j.preCreated);
    const dispFormal = dispList.filter(j => j && !j.preCreated);
    const formalRawJobs = disambiguateJobsByForeman(rawFormal.length ? rawFormal : dispFormal);
    const preJobs = dispList.filter(j => j && j.preCreated && !j.absorbedByTeamKey).map(j => ({ ...j }));

    const nextAssignments = { ...(assignments && typeof assignments === "object" ? assignments : {}) };
    const nextManual = { ...(manualAssignments && typeof manualAssignments === "object" ? manualAssignments : {}) };
    const nextNotes = { ...(workNotes && typeof workNotes === "object" ? workNotes : {}) };
    const migratedNotes = {};
    const absorbedMap = {};
    let didAutoAbsorb = false;

    if (!formalRawJobs.length) {
      const draftJobs = preJobs.map(j => ({ ...j, preStatus: "draft" }));
      return {
        jobs: draftJobs,
        keptPreJobs: draftJobs,
        assignments: nextAssignments,
        manualAssignments: nextManual,
        workNotes: nextNotes,
        migratedNotes,
        absorbedMap,
        didAutoAbsorb: false,
        hasRawUpload: false,
        preOnly: draftJobs.length > 0,
        needsAlignCount: 0
      };
    }

    // 保留正式工作中已記錄的 absorbedPre
    const excelGroupMap = new Map();
    for (const j of formalRawJobs) {
      const teamKey = `${j.contract}|||${j.crew}`;
      if (!excelGroupMap.has(teamKey)) {
        excelGroupMap.set(teamKey, {
          teamKey,
          contract: j.contract,
          crew: j.crew,
          zoneKey: matchZoneKey(j.contract),
          jobs: []
        });
      }
      excelGroupMap.get(teamKey).jobs.push(j);
      if (j.absorbedPre && !absorbedMap[teamKey]) {
        absorbedMap[teamKey] = j.absorbedPre;
      }
    }
    const excelTeams = [...excelGroupMap.values()];

    const preGroupMap = new Map();
    for (const j of preJobs) {
      const teamKey = `${j.contract}|||${j.crew}`;
      if (!preGroupMap.has(teamKey)) {
        preGroupMap.set(teamKey, {
          teamKey,
          contract: j.contract,
          crew: j.crew,
          zoneKey: matchZoneKey(j.contract),
          hasExplicitCrew: !!j.hasExplicitCrew,
          keepStandalone: !!j.keepStandalone,
          jobs: []
        });
      } else {
        const g = preGroupMap.get(teamKey);
        g.hasExplicitCrew = g.hasExplicitCrew || !!j.hasExplicitCrew;
        g.keepStandalone = g.keepStandalone || !!j.keepStandalone;
      }
      preGroupMap.get(teamKey).jobs.push(j);
    }
    const preTeams = [...preGroupMap.values()];

    const preCountByZone = new Map();
    for (const pt of preTeams) {
      if (pt.keepStandalone) continue;
      preCountByZone.set(pt.zoneKey, (preCountByZone.get(pt.zoneKey) || 0) + 1);
    }

    const claimedExcelKeys = new Set();
    const keptPreJobs = [];
    let needsAlignCount = 0;

    for (const pt of preTeams) {
      if (pt.keepStandalone) {
        pt.jobs.forEach(j => keptPreJobs.push({ ...j, preStatus: "standalone", alignCandidates: [] }));
        continue;
      }

      const zoneCandidates = excelTeams.filter(et => et.zoneKey === pt.zoneKey);
      if (!zoneCandidates.length) {
        pt.jobs.forEach(j => keptPreJobs.push({ ...j, preStatus: "unmatched", alignCandidates: [] }));
        continue;
      }

      const unclaimed = zoneCandidates.filter(et => !claimedExcelKeys.has(et.teamKey));
      let matchedTarget = null;

      if (pt.hasExplicitCrew) {
        const preVariants = normalizeCrewVariants(pt.crew);
        if (preVariants.length) {
          const exactMatches = unclaimed.filter(et => {
            const ev = normalizeCrewVariants(et.crew);
            return preVariants.some(pv => ev.includes(pv));
          });
          if (exactMatches.length === 1) {
            matchedTarget = exactMatches[0];
          } else if (!exactMatches.length) {
            const fuzzyMatches = unclaimed.filter(et => {
              const ev = normalizeCrewVariants(et.crew);
              return preVariants.some(pv => ev.some(e => e.includes(pv) || pv.includes(e)));
            });
            if (fuzzyMatches.length === 1) matchedTarget = fuzzyMatches[0];
          }
        }
      } else if (zoneCandidates.length === 1 && preCountByZone.get(pt.zoneKey) === 1 && unclaimed.length === 1) {
        matchedTarget = unclaimed[0];
      }

      if (matchedTarget) {
        claimedExcelKeys.add(matchedTarget.teamKey);
        didAutoAbsorb = true;
        if (pt.teamKey !== matchedTarget.teamKey) {
          if (nextAssignments[pt.teamKey]?.staffId && !nextAssignments[matchedTarget.teamKey]?.staffId) {
            nextAssignments[matchedTarget.teamKey] = { ...nextAssignments[pt.teamKey], manual: true };
          }
          if (nextManual[pt.teamKey] && !nextManual[matchedTarget.teamKey]) {
            nextManual[matchedTarget.teamKey] = nextManual[pt.teamKey];
          }
          delete nextAssignments[pt.teamKey];
          delete nextManual[pt.teamKey];

          if (nextNotes[pt.teamKey] && !nextNotes[matchedTarget.teamKey]) {
            nextNotes[matchedTarget.teamKey] = nextNotes[pt.teamKey];
            migratedNotes[matchedTarget.teamKey] = nextNotes[pt.teamKey];
          }
          delete nextNotes[pt.teamKey];
        }
        absorbedMap[matchedTarget.teamKey] = {
          fromTeamKey: pt.teamKey,
          fromCrew: pt.crew,
          preDescriptions: [...new Set(pt.jobs.map(j => String(j.description || j.workSummary || "").trim()).filter(Boolean))],
          preLocations: [...new Set(pt.jobs.map(j => String(j.location || "").trim()).filter(Boolean))],
          preTimes: [...new Set(pt.jobs.map(j => String(j.time || "").trim()).filter(Boolean))]
        };
      } else {
        needsAlignCount++;
        const alignCandidates = zoneCandidates.map(et => ({
          teamKey: et.teamKey,
          contract: et.contract,
          crew: et.crew,
          summary: [...new Set(et.jobs.map(j => cleanWorkSummary(j.workSummary || j.description)).filter(Boolean))].join("／"),
          time: [...new Set(et.jobs.map(j => j.time).filter(Boolean))].join("、")
        }));
        pt.jobs.forEach(j => keptPreJobs.push({ ...j, preStatus: "needs_align", alignCandidates }));
      }
    }

    const enrichedFormal = formalRawJobs.map(j => {
      const tk = `${j.contract}|||${j.crew}`;
      return absorbedMap[tk] ? { ...j, absorbedPre: absorbedMap[tk] } : j;
    });

    return {
      jobs: [...enrichedFormal, ...keptPreJobs],
      keptPreJobs,
      assignments: nextAssignments,
      manualAssignments: nextManual,
      workNotes: nextNotes,
      migratedNotes,
      absorbedMap,
      didAutoAbsorb,
      hasRawUpload: true,
      preOnly: false,
      needsAlignCount
    };
  }

  function buildDailyWorkItemsFromPayload(payload, fallbackRoster, fallbackArchivedRoster) {
    const jobs = disambiguateJobsByForeman(payload?.jobs || []);
    const assignments = payload?.assignments || {};
    const roster = (payload?.roster && payload.roster.length) ? payload.roster : (fallbackRoster || []);
    const archivedRoster = Array.isArray(fallbackArchivedRoster)
      ? fallbackArchivedRoster
      : (loadJson("dispatch-roster-v2", { archivedRoster: [] }).archivedRoster || []);
    const supportWrap = readLocalSupportStaff();
    const allSupport = [...(supportWrap.active || []), ...(supportWrap.archived || [])];
    const groups = new Map();
    for (const job of jobs) {
      const key = `${job.contract}|||${job.crew}`;
      if (!groups.has(key)) groups.set(key, { contract: job.contract, crew: job.crew, jobs: [] });
      groups.get(key).jobs.push(job);
    }
    const teams = [...groups.values()].sort((a, b) => contractRank(a.contract) - contractRank(b.contract) || a.crew.localeCompare(b.crew, "zh-Hant"));
    return teams.map((team, idx) => {
      const key = `${team.contract}|||${team.crew}`;
      const saved = assignments[key] || {};
      const activeStaff = saved.staffId ? (roster.find(p => p.id === saved.staffId) || null) : null;
      const supportStaff = (!activeStaff && saved.staffId) ? (allSupport.find(p => p.id === saved.staffId) || null) : null;
      const archivedStaff = (!activeStaff && !supportStaff && saved.staffId) ? (archivedRoster.find(p => p.id === saved.staffId) || null) : null;
      const isSupportStaff = Boolean(supportStaff || (saved.staffId && String(saved.staffId).startsWith("support-")));
      const resolvedName = activeStaff
        ? activeStaff.name
        : (supportStaff
          ? supportStaff.name
          : (archivedStaff ? archivedStaff.name : (saved.staffId ? (saved.staffName || null) : null)));
      const preJob = team.jobs.find(j => j.preCreated);
      const absorbedJob = team.jobs.find(j => j.absorbedPre);
      return {
        order: idx + 1,
        category: workCategory(team.contract),
        contract: team.contract,
        crew: team.crew,
        staffId: activeStaff ? activeStaff.id : (saved.staffId || null),
        staffName: resolvedName,
        staffSupport: isSupportStaff,
        staffTransferred: Boolean(!activeStaff && !isSupportStaff && saved.staffId && (archivedStaff || saved.staffName)),
        manual: !!saved.manual,
        cancelled: Boolean(saved.cancelled),
        times: [...new Set(team.jobs.map(j => j.time).filter(Boolean))],
        foremen: [...new Set(team.jobs.map(j => String(j.foreman || "").replace(/[A-Za-z0-9+\-()（）\[\]【】:：/／,，;；.。*#\s]+/g, "").trim()).filter(Boolean))],
        descriptions: [...new Set(team.jobs.map(j => cleanWorkSummary(j.workSummary || j.description)).filter(Boolean))],
        fullDescriptions: [...new Set(team.jobs.map(j => String(j.description || j.workSummary || "").trim()).filter(Boolean))],
        locations: [...new Set(team.jobs.map(j => j.location).filter(Boolean))],
        jobCount: team.jobs.length,
        preCreated: !!preJob,
        preStatus: preJob?.preStatus || (preJob ? "draft" : null),
        keepStandalone: !!preJob?.keepStandalone,
        hasExplicitCrew: !!preJob?.hasExplicitCrew,
        alignCandidates: Array.isArray(preJob?.alignCandidates) ? preJob.alignCandidates : [],
        absorbedPre: absorbedJob?.absorbedPre || null
      };
    });
  }

  function loadJson(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || "null") || fallback; } catch (_) { return fallback; }
  }

  function saveJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { console.warn("本機快取寫入失敗:", key, e); }
  }

  const cloudState = {
    supabase: null,
    user: null,
    profile: null,
    ready: false,
    teamStateLoaded: false,
    pendingUsersCount: 0,
    historyRows: [],
    listeners: new Set()
  };

  function isApproved() {
    if (!cloudState.user) return false;
    const email = String(cloudState.user.email || "").trim().toLowerCase();
    if (ADMIN_EMAILS.includes(email) || email === GUEST_EMAIL) return true;
    return cloudState.profile?.approved === true;
  }

  function isPendingApproval() {
    return !!cloudState.user && !isApproved();
  }

  function needsPasswordChange() {
    return !!cloudState.user && isApproved() && cloudState.profile?.must_change_password === true;
  }

  function isLoggedIn() {
    return !!cloudState.user && isApproved() && !needsPasswordChange();
  }

  function isAdmin() {
    if (!isApproved()) return false;
    const email = String(cloudState.user.email || "").trim().toLowerCase();
    if (ADMIN_EMAILS.includes(email)) return true;
    return cloudState.profile?.sub_role === "admin" || cloudState.profile?.role === "admin";
  }

  function isAssistant() {
    if (!isApproved() || isAdmin()) return false;
    const email = String(cloudState.user.email || "").trim().toLowerCase();
    if (email === GUEST_EMAIL) return true;
    return cloudState.profile?.sub_role === "assistant" || cloudState.profile?.staff_id === "__assistant__";
  }

  function isSupervisor() {
    if (!isApproved() || isAdmin()) return false;
    return cloudState.profile?.sub_role === "supervisor" || cloudState.profile?.staff_id === "__supervisor__";
  }

  function isInspector() {
    return isLoggedIn() && !isAdmin() && !isAssistant() && !isSupervisor();
  }

  function isRestrictedInspector() {
    return isLoggedIn() && !isAdmin();
  }

  function canUploadWork() {
    return isAdmin() || isAssistant();
  }

  function canEditDailyNotes() {
    return isAdmin() || isInspector();
  }

  function canManageCoordPresets() {
    return isAdmin() || isInspector();
  }

  function canAccessTools() {
    return isAdmin() || isInspector() || isSupervisor();
  }

  function getMyStaffId() {
    if (!isApproved() || isAssistant() || isSupervisor()) return "";
    return cloudState.profile?.staff_id || localStorage.getItem("dispatch-my-staff-id") || "";
  }

  function getMyStaffName() {
    if (!isApproved() || isAssistant() || isSupervisor()) return "";
    const myId = getMyStaffId();
    if (!myId) return "";
    const rosterData = loadJson("dispatch-roster-v2", { roster: [] });
    const found = (rosterData.roster || []).find(s => s.id === myId);
    return found?.name || cloudState.profile?.staff_name || "";
  }

  function notifyListeners(reason) {
    for (const cb of cloudState.listeners) {
      try { cb({ ...getSnapshot(), reason }); } catch (e) { console.warn("AppCloud listener error", e); }
    }
  }

  function getSnapshot() {
    return {
      ready: cloudState.ready,
      loggedIn: isLoggedIn(),
      isApproved: isApproved(),
      isPendingApproval: isPendingApproval(),
      needsPasswordChange: needsPasswordChange(),
      pendingUsersCount: cloudState.pendingUsersCount,
      isAdmin: isAdmin(),
      isAssistant: isAssistant(),
      isSupervisor: isSupervisor(),
      isInspector: isInspector(),
      isRestrictedInspector: isRestrictedInspector(),
      canUploadWork: canUploadWork(),
      canEditDailyNotes: canEditDailyNotes(),
      canManageCoordPresets: canManageCoordPresets(),
      canAccessTools: canAccessTools(),
      user: cloudState.user,
      profile: cloudState.profile,
      myStaffId: getMyStaffId(),
      myStaffName: getMyStaffName(),
      supabase: cloudState.supabase,
      historyRows: cloudState.historyRows
    };
  }

  function injectSharedStylesAndModal() {
    if (!document.getElementById("app-cloud-shared-style")) {
      const style = document.createElement("style");
      style.id = "app-cloud-shared-style";
      style.textContent = `
        .module-nav{max-width:900px;gap:6px 14px}
        .module-nav a,.module-nav>span:not(.app-ver-badge){font-size:15px}
        .app-ver-badge,.module-nav span.app-ver-badge{font-size:12px;font-weight:800;color:#93c5fd;background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.18);padding:3px 8px;border-radius:12px;letter-spacing:.04em}
        .module-nav a.nav-btn,.nav-btn{background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.25);color:#fff;border-radius:6px;padding:5px 11px;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px;line-height:1.2;transition:all .15s;text-decoration:none}
        .nav-btn .nav-history-label{font-size:14px}
        .module-nav a.nav-btn:hover,.nav-btn:hover{background:#087f78;border-color:#087f78;color:#fff}
        .cloud-dot{width:7px;height:7px;border-radius:50%;background:#9bb0b8;display:inline-block;transition:all .2s}
        .cloud-dot.connected{background:#38d39f;box-shadow:0 0 6px #38d39f}
        .role-pill-nav,.module-nav span.role-pill-nav{font-size:12px;font-weight:800;padding:2px 7px;border-radius:10px;background:rgba(255,255,255,0.16);color:#e2f6f3}
        .role-pill-nav.admin{background:#fef3c7;color:#92400e}
        .role-pill-nav.inspector{background:#dbeafe;color:#1e40af}
        .role-pill-nav.assistant{background:#fef3c7;color:#78350f}
        .role-pill-nav.pending-alert{background:#fee2e2;color:#b91c1c;margin-left:3px}
        body.ac-gate-locked{overflow:hidden}
        body.ac-gate-locked > *:not(#app-login-gate){visibility:hidden}
        .ac-login-gate{position:fixed;inset:0;z-index:20000;background:linear-gradient(145deg,#0f293c 0%,#17364c 55%,#0b4f53 100%);display:flex;align-items:center;justify-content:center;padding:20px;overflow-y:auto;-webkit-overflow-scrolling:touch;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans TC",sans-serif}
        .ac-login-gate[hidden]{display:none!important}
        .ac-gate-card{background:#fff;border-radius:18px;box-shadow:0 28px 60px rgba(0,0,0,0.38);width:100%;max-width:440px;padding:28px 26px;border:1px solid rgba(255,255,255,0.2);color:#172a3a}
        .ac-gate-brand{display:flex;align-items:center;gap:12px;margin-bottom:18px}
        .ac-gate-mark{width:46px;height:46px;border-radius:12px;background:#0d2235;display:grid;place-items:center;overflow:hidden;flex:0 0 auto;box-shadow:0 4px 12px rgba(15,23,42,0.22)}
        .ac-gate-mark svg{width:100%;height:100%;display:block}
        .ac-gate-brand h2{margin:0;font-size:19px;font-weight:900;color:#17364c}
        .ac-gate-brand p{margin:3px 0 0;font-size:12px;color:#6d7b86}
        .ac-gate-loading{padding:26px 10px;text-align:center;color:#526673;font-size:13px;font-weight:700}
        .ac-gate-field{display:flex;flex-direction:column;gap:5px;margin-bottom:11px}
        .ac-gate-field label{font-size:12px;font-weight:700;color:#17364c}
        .ac-gate-field input{border:1px solid #cbd5e1;border-radius:9px;padding:10px 12px;font:inherit;font-size:14px;color:#172a3a;background:#fff}
        .ac-gate-field input:focus{outline:none;border-color:#087f78;box-shadow:0 0 0 3px rgba(8,127,120,0.12)}
        .ac-gate-submit{width:100%;padding:11px 16px;border:0;border-radius:9px;background:#087f78;color:#fff;font:800 14px inherit;cursor:pointer;margin-top:4px}
        .ac-gate-submit:hover{background:#066b65}
        .ac-gate-submit:disabled{opacity:.5;cursor:not-allowed}
        .ac-gate-foot{margin-top:14px;padding:10px 12px;border-radius:9px;background:#f4f8f9;font-size:11px;color:#526673;line-height:1.55}
        .ac-pending-box{background:#fffbeb;border:1px solid #fcd34d;border-radius:12px;padding:14px 15px;margin-bottom:12px}
        .ac-pending-title{font-size:15px;font-weight:900;color:#92400e;margin-bottom:8px}
        .ac-pending-acct{background:#fff;border:1px solid #fde68a;border-radius:8px;padding:8px 10px;font-size:12px;color:#17364c;margin-bottom:8px;word-break:break-all}
        .ac-pending-desc{margin:0;font-size:12px;color:#78350f;line-height:1.6}
        .ac-pending-actions{display:flex;flex-direction:column;gap:8px}
        .ac-modal-overlay{position:fixed;inset:0;background:rgba(18,40,56,0.6);backdrop-filter:blur(3px);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;overflow-y:auto;-webkit-overflow-scrolling:touch}
        .ac-modal-overlay[hidden]{display:none!important}
        .ac-modal-card{background:#fff;border-radius:16px;box-shadow:0 24px 48px rgba(0,0,0,0.25);width:100%;max-width:720px;max-height:90vh;display:flex;flex-direction:column;overflow:hidden;border:1px solid #dce5e9;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans TC",sans-serif}
        .ac-modal-head{padding:16px 20px;background:#17364c;color:#fff;display:flex;align-items:center;justify-content:space-between}
        .ac-modal-head h3{margin:0;font-size:15px;font-weight:800;display:flex;align-items:center;gap:8px}
        .ac-modal-close{background:none;border:0;color:#c6d8df;font-size:22px;cursor:pointer;line-height:1;padding:0 4px}
        .ac-modal-close:hover{color:#fff}
        .ac-modal-body{padding:18px 20px;overflow-y:auto;display:flex;flex-direction:column;gap:14px;color:#172a3a}
        .ac-auth-box{background:#f7fafb;border:1px solid #dce5e9;border-radius:12px;padding:14px}
        .ac-auth-box h4{margin:0 0 10px;font-size:13px;color:#17364c;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
        .ac-admin-box{background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:14px}
        .ac-admin-box[hidden]{display:none}
        .ac-admin-box h4{margin:0 0 10px;font-size:13px;color:#92400e;display:flex;align-items:center;justify-content:space-between;gap:8px}
        .ac-user-list{margin-top:8px;display:flex;flex-direction:column;gap:6px;max-height:200px;overflow-y:auto}
        .ac-user-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;background:#fff;border:1px solid #fde68a;border-radius:8px;padding:7px 10px;font-size:12px}
        .ac-user-row.is-pending{border-color:#fca5a5;background:#fef2f2}
        .ac-user-row select{border:1px solid #dce5e9;border-radius:6px;padding:4px 7px;font:inherit;font-size:11px;background:#fff}
        .ac-provider-tag{display:inline-block;font-size:10px;font-weight:800;padding:1px 6px;border-radius:5px;margin-left:5px;vertical-align:middle}
        .ac-provider-tag.ms{background:#dbeafe;color:#1d4ed8}
        .ac-provider-tag.pw{background:#f1f5f9;color:#475569}
        .ac-reg-details{margin-top:8px;border:1px dashed #fcd34d;border-radius:8px;padding:8px 10px;background:rgba(255,255,255,0.6)}
        .ac-reg-details summary{cursor:pointer;font-size:12px;font-weight:700;color:#92400e}
        .ac-reg-details[open] summary{margin-bottom:8px}
        .ac-btn.danger{border-color:#fecaca;color:#b91c1c;background:#fff}
        .ac-btn.danger:hover{background:#fef2f2}
        .ac-btn.warn{border-color:#fed7aa;color:#c2410c;background:#fff}
        .ac-btn.warn:hover{background:#fff7ed}
        .ac-ms-btn{width:100%;display:flex;align-items:center;justify-content:center;gap:9px;padding:10px 14px;border-radius:9px;border:1px solid #cbd5e1;background:#fff;color:#1e293b;font:700 13px inherit;cursor:pointer;margin-bottom:10px;transition:.15s;box-shadow:0 1px 3px rgba(0,0,0,0.05)}
        .ac-ms-btn:hover{background:#f8fafc;border-color:#087f78}
        .ac-divider{display:flex;align-items:center;gap:8px;font-size:11px;color:#82909a;margin:8px 0}
        .ac-divider::before,.ac-divider::after{content:"";flex:1;height:1px;background:#e2e8f0}
        .ac-auth-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
        .ac-auth-row input,.ac-auth-row select{min-width:130px;flex:1;border:1px solid #dce5e9;border-radius:7px;padding:8px 10px;font:inherit;font-size:12px;background:#fff;color:#172a3a}
        .ac-btn{border:1px solid #dce5e9;border-radius:7px;padding:8px 12px;background:#fff;color:#17364c;font:700 11px inherit;cursor:pointer;white-space:nowrap}
        .ac-btn.primary{background:#087f78;border-color:#087f78;color:#fff}
        .ac-btn:disabled{opacity:.45;cursor:not-allowed}
        .ac-status{font-size:11px;color:#6d7b86;margin:8px 0 0;line-height:1.5}
        .ac-status.error{color:#b42318}
        .ac-role-badge{font-size:11px;font-weight:800;padding:3px 8px;border-radius:6px}
        .ac-role-admin{background:#fef3c7;color:#92400e;border:1px solid #fde68a}
        .ac-role-inspector{background:#dbeafe;color:#1e40af;border:1px solid #bfdbfe}
        .ac-role-assistant{background:#fef3c7;color:#92400e;border:1px solid #fcd34d}
        .ac-role-supervisor{background:#f3e8ff;color:#6b21a8;border:1px solid #d8b4fe}
        .role-pill-nav.supervisor{background:#f3e8ff;color:#581c87}
        .ac-bind-row{margin-top:10px;padding-top:10px;border-top:1px dashed #cbd5e1;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px}
        .ac-bind-row[hidden]{display:none}
        .ac-bind-row select{border:1px solid #dce5e9;border-radius:7px;padding:6px 9px;font:inherit;font-size:12px;background:#fff}
        .ac-history-list{display:flex;flex-direction:column;gap:8px;max-height:280px;overflow-y:auto;border:1px solid #dce5e9;border-radius:10px;padding:8px;background:#fbfcfc}
        .ac-history-item{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;background:#fff;border:1px solid #dce5e9;border-radius:8px;gap:10px}
        .ac-history-item:hover{border-color:#087f78}
        .ac-history-date{font-size:13px;font-weight:800;color:#17364c}
        .ac-history-badge{font-size:10px;color:#087f78;background:#dff3ef;padding:2px 6px;border-radius:4px;font-weight:700;margin-left:6px}
        .ac-history-meta{font-size:11px;color:#6d7b86;margin-top:2px}
        .ac-history-empty{padding:22px 14px;text-align:center;color:#6d7b86;font-size:12px}
        .ac-notice{font-size:11px;color:#526673;line-height:1.5;background:#f4f8f9;padding:9px 12px;border-radius:8px}
        .rbac-banner{margin:0 0 16px;padding:11px 16px;border-radius:10px;background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a;font-size:12px;line-height:1.5;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
        .rbac-banner[hidden]{display:none}
        body.ac-role-inspector-only .module-nav a[href="upload.html"],body.ac-role-inspector-only .module-nav a[href="index.html"]{display:none!important}
        body.ac-role-assistant-only .module-nav a[href="index.html"],body.ac-role-assistant-only .module-nav a[href="coordinates.html"],body.ac-role-assistant-only .module-nav a[href="tools.html"]{display:none!important}
        @media (max-width:640px){
          header{padding:12px 14px!important;flex-direction:column!important;align-items:stretch!important;gap:10px!important}
          .module-nav{flex-wrap:nowrap!important;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;justify-content:flex-start!important;width:100%!important;max-width:100%!important;gap:10px!important;padding-bottom:2px}
          .module-nav::-webkit-scrollbar{display:none}
          .module-nav>.muted{display:none!important}
          .module-nav a{font-size:14px!important;padding:3px 0}
          .module-nav a.nav-btn,.nav-btn{font-size:13px!important;padding:5px 10px!important;flex:0 0 auto}
          .ac-gate-card{padding:22px 18px;border-radius:14px}
          .ac-gate-field input,.ac-auth-row input,.ac-auth-row select{font-size:16px}
          .ac-modal-overlay{padding:10px}
          .ac-modal-card{max-height:92vh;border-radius:14px}
          .ac-modal-head{padding:13px 16px}
          .ac-modal-body{padding:14px 15px}
          .ac-history-item{flex-direction:column;align-items:stretch}
        }
        @media (max-height:540px) and (orientation:landscape){
          header{padding:8px max(14px,env(safe-area-inset-right)) 8px max(14px,env(safe-area-inset-left))!important;flex-direction:row!important;align-items:center!important;gap:10px!important}
          .brand .mark{width:32px;height:32px;font-size:16px;border-radius:9px}
          .brand strong{font-size:15px}
          .brand span{display:none}
          .module-nav{flex-wrap:nowrap!important;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;justify-content:flex-end;gap:10px!important;flex:1;min-width:0;max-width:none!important}
          .module-nav::-webkit-scrollbar{display:none}
          .module-nav>.muted{display:none!important}
          .module-nav a{font-size:13.5px!important}
          .module-nav a.nav-btn,.nav-btn{font-size:12.5px!important;padding:4px 9px!important;flex:0 0 auto}
          main{margin-top:12px!important;padding-bottom:28px!important;padding-left:max(14px,env(safe-area-inset-left))!important;padding-right:max(14px,env(safe-area-inset-right))!important}
          .intro{margin-bottom:10px!important}
          .intro .eyebrow{display:none}
          .intro h1{font-size:20px!important;margin:2px 0!important}
          .ac-login-gate{align-items:flex-start;padding:10px 16px}
          .ac-gate-card{padding:16px 20px;margin:0 auto}
          .ac-gate-brand{margin-bottom:10px}
          .ac-gate-foot{margin-top:8px;padding:7px 10px}
          .ac-modal-overlay{align-items:flex-start;padding:8px 12px}
          .ac-modal-card{max-height:94vh}
          .ac-modal-head{padding:10px 16px}
          .ac-modal-body{padding:12px 16px;gap:10px}
        }
      `;
      document.head.appendChild(style);
    }

    // 確保頁面上只有一個 #app-login-gate 與 #history-modal
    const oldGate = document.getElementById("app-login-gate");
    if (oldGate) oldGate.remove();

    const gate = document.createElement("div");
    gate.className = "ac-login-gate";
    gate.id = "app-login-gate";
    gate.innerHTML = `
      <div class="ac-gate-card" role="dialog" aria-modal="true" aria-labelledby="ac-gate-title">
        <div class="ac-gate-brand">
          <div class="ac-gate-mark" aria-hidden="true"><svg viewBox="0 0 64 64"><defs><linearGradient id="gm-bg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#0b2136"/><stop offset="55%" stop-color="#17364c"/><stop offset="100%" stop-color="#0c323b"/></linearGradient><linearGradient id="gm-rim" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#fde047"/><stop offset="50%" stop-color="#59c5b2"/><stop offset="100%" stop-color="#38bdf8"/></linearGradient><linearGradient id="gm-head" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#47667d"/><stop offset="35%" stop-color="#223e54"/><stop offset="100%" stop-color="#132534"/></linearGradient><linearGradient id="gm-gold" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#fef08a"/><stop offset="55%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#d97706"/></linearGradient><linearGradient id="gm-grip" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#5c3317"/><stop offset="50%" stop-color="#8b4e24"/><stop offset="100%" stop-color="#462510"/></linearGradient></defs><rect x="2" y="2" width="60" height="60" rx="15" fill="url(#gm-bg)" stroke="url(#gm-rim)" stroke-width="2.4"/><path d="M12 18 L18 22 L14 26" fill="none" stroke="#fde047" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M44 10 L40 16 L46 18 L41 25" fill="none" stroke="#5eead4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 38 L16 36 L14 43 L20 42" fill="none" stroke="#38bdf8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M48 34 L54 32 L51 39" fill="none" stroke="#fde047" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(1 1) rotate(-35 32 33)"><rect x="29" y="29" width="6" height="19" rx="1.5" fill="url(#gm-grip)" stroke="#1e293b" stroke-width="1"/><path d="M29 33 L35 35 M29 38 L35 40 M29 43 L35 45" stroke="#d97706" stroke-width="1.2" stroke-linecap="round"/><rect x="28" y="47.5" width="8" height="4" rx="1" fill="#cbd5e1" stroke="#334155" stroke-width="0.8"/><polygon points="29.5,51.5 34.5,51.5 33.2,56.2 30.8,56.2" fill="url(#gm-gold)"/><rect x="31.3" y="56" width="1.4" height="3.2" rx="0.6" fill="#e2e8f0"/><rect x="27" y="9.5" width="10" height="4" rx="1.6" fill="url(#gm-gold)" stroke="#132534" stroke-width="0.9"/><polygon points="15,15.5 18.5,13 45.5,13 49,15.5 49,27.5 45.5,30 18.5,30 15,27.5" fill="url(#gm-head)" stroke="#fde047" stroke-width="1.4" stroke-linejoin="round"/><path d="M16.5 17.5 L18.5 17.5 L18.5 25.5 L16.5 25.5" fill="none" stroke="#5eead4" stroke-width="1.2" stroke-linecap="round"/><path d="M47.5 17.5 L45.5 17.5 L45.5 25.5 L47.5 25.5" fill="none" stroke="#5eead4" stroke-width="1.2" stroke-linecap="round"/><rect x="21" y="15.5" width="22" height="12" rx="2" fill="#0d2235" stroke="#5eead4" stroke-width="1.1"/><path d="M22.5 18.5 H25 M22.5 24.5 H25 M39 18.5 H41.5 M39 24.5 H41.5" stroke="#38bdf8" stroke-width="1" stroke-linecap="round"/><circle cx="32" cy="21.5" r="4.8" fill="none" stroke="url(#gm-gold)" stroke-width="1.4"/><polygon points="32.7,17.8 29.6,21.9 31.8,21.9 31.1,25.2 34.4,21 32.1,21" fill="#fde047"/></g></svg></div>
          <div>
            <h2 id="ac-gate-title">台電檢驗員派工系統</h2>
            <p>TAIPOWER INSPECTOR · 團隊雲端認證閘門</p>
          </div>
        </div>
        <div id="ac-gate-loading" class="ac-gate-loading">正在驗證 Supabase 雲端登入狀態…</div>
        <div id="ac-gate-form-wrap" hidden>
          <button type="button" class="ac-ms-btn" id="ac-gate-ms-login">
            <svg width="16" height="16" viewBox="0 0 21 21" aria-hidden="true"><rect x="1" y="1" width="9" height="9" fill="#f25022"/><rect x="11" y="1" width="9" height="9" fill="#7fba00"/><rect x="1" y="11" width="9" height="9" fill="#00a4ef"/><rect x="11" y="11" width="9" height="9" fill="#ffb900"/></svg>
            使用公司 Microsoft 帳號登入（須經管理員開通）
          </button>
          <div class="ac-divider">或使用系統帳號／Email 密碼登入</div>
          <form id="ac-gate-form">
            <div class="ac-gate-field">
              <label for="ac-gate-email">帳號或電子郵件</label>
              <input id="ac-gate-email" type="text" autocomplete="username" placeholder="帳號簡稱（如 guest）或完整 Email" required>
            </div>
            <div class="ac-gate-field">
              <label for="ac-gate-password">密碼</label>
              <input id="ac-gate-password" type="password" autocomplete="current-password" placeholder="請輸入密碼" required>
            </div>
            <button id="ac-gate-login-btn" class="ac-gate-submit" type="submit">登入系統</button>
          </form>
          <p id="ac-gate-msg" class="ac-status" role="status"></p>
          <div class="ac-gate-foot">
            🔒 本系統採公司 Microsoft 帳號結合管理員核准控管，未經開通的 Microsoft 帳號無法存取任何資料。<br>
            首次以公司 Microsoft 帳號登入後須等候管理員審核開通；或請管理員事先將您的公司 Email 加入開通白名單即可直接進入。
          </div>
        </div>
        <div id="ac-gate-pending-wrap" hidden>
          <div class="ac-pending-box">
            <div class="ac-pending-title">⏳ 帳號待管理員核准開通</div>
            <div id="ac-gate-pending-account" class="ac-pending-acct"></div>
            <p class="ac-pending-desc">
              您已成功驗證 Microsoft 身份，但此帳號尚未經管理員開通權限，目前無法瀏覽或寫入系統任何資料。<br>
              請通知管理員（<code>${esc(ADMIN_EMAIL)}</code>）於「帳號管理」核准開通並綁定姓名後，點擊下方按鈕重新驗證即可進入。
            </p>
          </div>
          <div class="ac-pending-actions">
            <button id="ac-gate-recheck-btn" class="ac-gate-submit" type="button">🔄 重新檢查開通狀態</button>
            <button id="ac-gate-switch-btn" class="ac-btn" type="button" style="width:100%;padding:10px 14px;font-size:13px">登出／切換其他帳號</button>
          </div>
          <p id="ac-gate-pending-msg" class="ac-status" role="status"></p>
        </div>
        <div id="ac-gate-chgpw-wrap" hidden>
          <div class="ac-pending-box" style="background:#f0f9ff;border-color:#7dd3fc">
            <div class="ac-pending-title" style="color:#0369a1">🔐 首次登入／重設後必須變更密碼</div>
            <div id="ac-gate-chgpw-account" class="ac-pending-acct"></div>
            <p class="ac-pending-desc" style="color:#0c4a6e">
              為維護系統安全，預設初始密碼 <code>123456</code> 不可繼續使用；管理員無法得知您設定的新密碼，請立即變更專屬密碼。
            </p>
          </div>
          <form id="ac-gate-chgpw-form">
            <div class="ac-gate-field">
              <label for="ac-new-pw">新密碼（至少 6 碼，不可為 123456）</label>
              <input id="ac-new-pw" type="password" autocomplete="new-password" placeholder="請輸入新密碼" required minlength="6">
            </div>
            <div class="ac-gate-field">
              <label for="ac-new-pw-confirm">確認新密碼</label>
              <input id="ac-new-pw-confirm" type="password" autocomplete="new-password" placeholder="請再次輸入新密碼" required minlength="6">
            </div>
            <button id="ac-gate-chgpw-btn" class="ac-gate-submit" type="submit">✓ 儲存新密碼並進入系統</button>
          </form>
          <button id="ac-gate-chgpw-logout-btn" class="ac-btn" type="button" style="width:100%;padding:10px 14px;font-size:13px;margin-top:8px">登出／切換其他帳號</button>
          <p id="ac-gate-chgpw-msg" class="ac-status" role="status"></p>
        </div>
      </div>
    `;
    document.body.appendChild(gate);
    document.body.classList.add("ac-gate-locked");

    const oldModal = document.getElementById("history-modal");
    if (oldModal) oldModal.remove();

    const modal = document.createElement("div");
    modal.className = "ac-modal-overlay";
    modal.id = "history-modal";
    modal.hidden = true;
    modal.innerHTML = `
      <div class="ac-modal-card" role="dialog" aria-modal="true" aria-labelledby="ac-modal-title">
        <div class="ac-modal-head">
          <h3 id="ac-modal-title">☁ 雲端帳號與歷史查詢</h3>
          <button class="ac-modal-close" id="ac-modal-close" type="button" aria-label="關閉">×</button>
        </div>
        <div class="ac-modal-body">
          <div class="ac-auth-box">
            <h4>
              <span>雲端帳號與角色權限</span>
              <span id="ac-user-status" style="font-size:11px;color:#6d7b86">檢查連線中…</span>
            </h4>
            <div id="ac-auth-inputs">
              <button type="button" class="ac-ms-btn" id="ac-ms-login">
                <svg width="16" height="16" viewBox="0 0 21 21" aria-hidden="true"><rect x="1" y="1" width="9" height="9" fill="#f25022"/><rect x="11" y="1" width="9" height="9" fill="#7fba00"/><rect x="1" y="11" width="9" height="9" fill="#00a4ef"/><rect x="11" y="11" width="9" height="9" fill="#ffb900"/></svg>
                使用公司 Microsoft 帳號登入（須經管理員開通）
              </button>
              <div class="ac-divider">或使用系統帳號／Email 密碼登入</div>
              <div class="ac-auth-row">
                <input id="ac-email" type="text" autocomplete="username" placeholder="帳號或 Email（例：guest）">
                <input id="ac-password" type="password" autocomplete="current-password" placeholder="密碼">
                <button id="ac-login" class="ac-btn primary" type="button">登入</button>
              </div>
            </div>
            <div id="ac-auth-logged" hidden>
              <div class="ac-auth-row">
                <span id="ac-email-label" style="font-size:13px;font-weight:800;color:#17364c"></span>
                <span id="ac-role-badge" class="ac-role-badge"></span>
                <button id="ac-refresh" class="ac-btn" type="button" style="margin-left:auto">重新整理同步</button>
                <button id="ac-logout" class="ac-btn" type="button">登出</button>
              </div>
              <div class="ac-bind-row" id="ac-bind-row">
                <label for="ac-bind-staff" style="font-weight:700;color:#17364c">對應同仁姓名：</label>
                <select id="ac-bind-staff"></select>
                <span style="color:#6d7b86;font-size:11px" id="ac-bind-hint">一般檢驗員請綁定自己的姓名，即可於「每月出勤」點擊本人休假／加班</span>
              </div>
            </div>
            <p id="ac-auth-msg" class="ac-status" role="status"></p>
          </div>
          <div class="ac-admin-box" id="ac-admin-box" hidden>
            <h4>
              <span>👑 管理員專屬：Microsoft 核准開通與帳號權限管理</span>
              <span style="font-size:11px;font-weight:600;color:#b45309">未經開通的 Microsoft 帳號會被攔截</span>
            </h4>
            <div id="ac-pending-section" hidden style="margin-bottom:12px">
              <div style="font-size:12px;font-weight:800;color:#b91c1c;margin-bottom:6px">
                🔔 待審核開通申請（<span id="ac-pending-count-label">0</span>）
              </div>
              <div class="ac-user-list" id="ac-pending-list"></div>
            </div>
            <div style="margin-bottom:10px;padding-bottom:10px;border-bottom:1px dashed #fcd34d">
              <div style="font-size:12px;font-weight:800;color:#92400e;margin-bottom:6px">🟦 預先開通公司 Microsoft 帳號（白名單，免設密碼）</div>
              <div class="ac-auth-row">
                <input id="ac-pre-email" type="email" placeholder="同仁公司 Microsoft Email（例：u123456@taipower.com.tw）">
                <select id="ac-pre-role" style="flex:0 0 135px">
                  <option value="inspector">檢驗員</option>
                  <option value="assistant">助理（僅上傳工作）</option>
                  <option value="supervisor">上級長官（全站唯讀）</option>
                  <option value="admin">管理員</option>
                </select>
                <select id="ac-pre-staff" style="flex:0 0 130px"></select>
                <button id="ac-pre-btn" class="ac-btn primary" type="button">➕ 加入白名單</button>
              </div>
              <div class="ac-user-list" id="ac-preapproved-list"></div>
            </div>
            <details class="ac-reg-details">
              <summary>🔑 建立傳統帳號（預設密碼 123456，首登強制改密碼）</summary>
              <div class="ac-auth-row">
                <input id="ac-reg-email" type="text" placeholder="新帳號或 Email（例：u123456）">
                <select id="ac-reg-role" style="flex:0 0 135px">
                  <option value="inspector">檢驗員</option>
                  <option value="assistant">助理（僅上傳工作）</option>
                  <option value="supervisor">上級長官（全站唯讀）</option>
                  <option value="admin">管理員</option>
                </select>
                <select id="ac-reg-staff" style="flex:0 0 130px"></select>
                <button id="ac-reg-btn" class="ac-btn primary" type="button">➕ 建立帳號（密碼 123456）</button>
              </div>
              <div style="font-size:11px;color:#92400e;margin-top:6px">預設初始密碼皆為 <strong>123456</strong>；人員登入後必須第一時間自行變更密碼，管理員無法得知其新密碼，僅能點擊「重設密碼」還原為 123456。</div>
            </details>
            <p id="ac-admin-msg" class="ac-status"></p>
            <div style="font-size:12px;font-weight:800;color:#92400e;margin-top:8px">已開通系統帳號</div>
            <div class="ac-user-list" id="ac-user-list"></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong style="font-size:13px;color:#17364c">團隊雲端歷史與預存紀錄</strong>
              <small style="font-size:11px;color:#6d7b86">點擊「查看每日工作」將直接開啟每日工作總表</small>
            </div>
            <div class="ac-history-list" id="ac-history-list">
              <div class="ac-history-empty">尚未登入或正在載入…</div>
            </div>
          </div>
          <div class="ac-notice">
            💡 <strong>帳號開通與權限說明：</strong>同仁首次使用公司 Microsoft 帳號登入後，須由最高使用者（<code>${esc(ADMIN_EMAIL)}</code>）核准開通（或預先加入白名單）方可使用；助理（如 <code>guest</code>）僅可於「每月出勤」、「每日工作」與「上傳工作」查看及匯入施工資料；上級長官可瀏覽全部頁面與雲端資料但全程唯讀無修改權限；一般檢驗員可於「每月出勤」點選本人狀態與於「每日工作」填寫備註及驗收紀錄。
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  function setAuthMsg(msg, isError = false) {
    for (const id of ["ac-auth-msg", "ac-gate-msg", "ac-gate-pending-msg", "ac-gate-chgpw-msg"]) {
      const el = document.getElementById(id);
      if (el) {
        el.textContent = msg;
        el.classList.toggle("error", isError);
      }
    }
  }

  function setAdminMsg(msg, isError = false) {
    const el = document.getElementById("ac-admin-msg");
    if (el) {
      el.textContent = msg;
      el.classList.toggle("error", isError);
    }
  }

  function buildStaffOptionsHtml(roster, selectedId, emptyLabel = "-- 未綁定姓名 --", archivedRoster = [], fallbackName = "") {
    let archivedOpt = "";
    if (selectedId && !roster.some(s => s.id === selectedId)) {
      const archived = (archivedRoster || []).find(s => s.id === selectedId);
      const labelName = archived ? archived.name : fallbackName;
      if (labelName) {
        archivedOpt = `<option value="${esc(selectedId)}" selected disabled>${esc(labelName)}（調走）</option>`;
      }
    }
    return `<option value="">${esc(emptyLabel)}</option>` +
      archivedOpt +
      roster.map(s => `<option value="${esc(s.id)}"${s.id === selectedId ? " selected" : ""}>${esc(s.name)}</option>`).join("");
  }

  function buildRoleAssignmentFields(targetSubRole, staffId, assistantLabel = "助理專用") {
    const rosterData = loadJson("dispatch-roster-v2", { roster: [] });
    const staffObj = (rosterData.roster || []).find(s => s.id === staffId) || null;
    const isAsst = targetSubRole === "assistant";
    const isSup = targetSubRole === "supervisor";
    return {
      role: targetSubRole === "admin" ? "admin" : "inspector",
      sub_role: targetSubRole,
      staff_id: isAsst ? "__assistant__" : (isSup ? "__supervisor__" : (staffId || null)),
      staff_name: isAsst ? assistantLabel : (isSup ? "上級長官（唯讀）" : (staffObj ? staffObj.name : null))
    };
  }

  function populateBindSelect() {
    const rosterData = loadJson("dispatch-roster-v2", { roster: [], archivedRoster: [] });
    const roster = rosterData.roster || [];
    const archivedRoster = rosterData.archivedRoster || [];
    const myId = getMyStaffId();
    const bindSel = document.getElementById("ac-bind-staff");
    if (bindSel) bindSel.innerHTML = buildStaffOptionsHtml(roster, myId, "-- 請選擇您的姓名 --");
    for (const id of ["ac-reg-staff", "ac-pre-staff"]) {
      const el = document.getElementById(id);
      if (el) el.innerHTML = buildStaffOptionsHtml(roster, el.value, "-- 綁定姓名（選填）--");
    }
  }

  function updateNavHistoryBadge() {
    const signedIn = isLoggedIn();
    const admin = isAdmin();
    const assistant = isAssistant();
    const supervisor = isSupervisor();
    const myName = getMyStaffName();
    document.querySelectorAll(".cloud-dot").forEach(dot => dot.classList.toggle("connected", signedIn));
    const navBtn = document.getElementById("nav-history-btn");
    if (!navBtn) return;
    let labelSpan = navBtn.querySelector(".nav-history-label");
    if (!labelSpan) {
      const dotHtml = '<span class="cloud-dot' + (signedIn ? " connected" : "") + '" id="nav-cloud-dot"></span>';
      navBtn.innerHTML = `${dotHtml}<span class="nav-history-label">歷史查詢</span>`;
      labelSpan = navBtn.querySelector(".nav-history-label");
    }
    if (!signedIn) {
      labelSpan.textContent = "歷史查詢 / 登入";
      navBtn.title = "點擊登入 Microsoft 或系統帳號並查詢歷史紀錄";
    } else if (admin) {
      const pendingBadge = cloudState.pendingUsersCount > 0
        ? ` <span class="role-pill-nav pending-alert">🔔 ${cloudState.pendingUsersCount} 待開通</span>`
        : "";
      labelSpan.innerHTML = `歷史查詢 <span class="role-pill-nav admin">👑 管理員</span>${pendingBadge}`;
      navBtn.title = `最高使用者：${formatUserDisplay(cloudState.user.email)}`;
    } else if (assistant) {
      labelSpan.innerHTML = `歷史查詢 <span class="role-pill-nav assistant">📤 助理(${esc(formatUserDisplay(cloudState.user.email).replace("（助理專用）", ""))})</span>`;
      navBtn.title = `助理專用帳號：${cloudState.user.email}`;
    } else if (supervisor) {
      labelSpan.innerHTML = `歷史查詢 <span class="role-pill-nav supervisor">👁 上級長官</span>`;
      navBtn.title = `上級長官（全站唯讀）：${formatUserDisplay(cloudState.user.email)}`;
    } else {
      const displayTag = myName ? `👤 ${esc(myName)}` : "👤 檢驗員";
      labelSpan.innerHTML = `歷史查詢 <span class="role-pill-nav inspector">${displayTag}</span>`;
      navBtn.title = `檢驗員：${cloudState.user.email}`;
    }
  }

  function updateHeaderAndModalUI() {
    document.querySelectorAll(".app-ver-badge").forEach(el => {
      el.textContent = window.APP_VERSION;
    });
    const signedIn = isLoggedIn();
    const pending = isPendingApproval();
    const mustChangePw = needsPasswordChange();
    const admin = isAdmin();
    const assistant = isAssistant();
    const supervisor = isSupervisor();
    const assistantOnly = assistant;
    const inspectorOnly = isInspector();
    document.body?.classList?.toggle?.("ac-role-inspector-only", inspectorOnly);
    document.body?.classList?.toggle?.("ac-role-assistant-only", assistantOnly);
    document.body?.classList?.toggle?.("ac-role-supervisor-only", supervisor);
    document.querySelectorAll?.('.module-nav a[href="upload.html"]')?.forEach(el => {
      el.hidden = inspectorOnly;
      if (el.style) el.style.display = inspectorOnly ? "none" : "";
    });
    document.querySelectorAll?.('.module-nav a[href="index.html"]')?.forEach(el => {
      const hide = inspectorOnly || assistantOnly;
      el.hidden = hide;
      if (el.style) el.style.display = hide ? "none" : "";
    });
    document.querySelectorAll?.('.module-nav a[href="coordinates.html"], .module-nav a[href="tools.html"]')?.forEach(el => {
      el.hidden = assistantOnly;
      if (el.style) el.style.display = assistantOnly ? "none" : "";
    });

    const gate = document.getElementById("app-login-gate");
    const gateLoading = document.getElementById("ac-gate-loading");
    const gateFormWrap = document.getElementById("ac-gate-form-wrap");
    const gatePendingWrap = document.getElementById("ac-gate-pending-wrap");
    const gatePendingAcct = document.getElementById("ac-gate-pending-account");
    const gateChgPwWrap = document.getElementById("ac-gate-chgpw-wrap");
    const gateChgPwAcct = document.getElementById("ac-gate-chgpw-account");
    if (gate) {
      if (signedIn) {
        gate.hidden = true;
        document.body.classList.remove("ac-gate-locked");
        if (gatePendingWrap) gatePendingWrap.hidden = true;
        if (gateChgPwWrap) gateChgPwWrap.hidden = true;
      } else {
        gate.hidden = false;
        document.body.classList.add("ac-gate-locked");
        if (pending) {
          if (gateLoading) gateLoading.hidden = true;
          if (gateFormWrap) gateFormWrap.hidden = true;
          if (gateChgPwWrap) gateChgPwWrap.hidden = true;
          if (gatePendingWrap) gatePendingWrap.hidden = false;
          if (gatePendingAcct && cloudState.user) {
            const dispName = cloudState.profile?.display_name || cloudState.user.user_metadata?.full_name || cloudState.user.user_metadata?.name || "";
            const provider = cloudState.profile?.auth_provider || cloudState.user.app_metadata?.provider || "email";
            const tag = provider === "azure" ? '<span class="ac-provider-tag ms">Microsoft</span>' : '<span class="ac-provider-tag pw">Email</span>';
            gatePendingAcct.innerHTML = `<strong>${esc(dispName || cloudState.user.email || "")}</strong>${tag}<div style="font-size:11px;color:#6d7b86;margin-top:2px">${esc(cloudState.user.email || "")}</div>`;
          }
        } else if (mustChangePw) {
          if (gateLoading) gateLoading.hidden = true;
          if (gateFormWrap) gateFormWrap.hidden = true;
          if (gatePendingWrap) gatePendingWrap.hidden = true;
          if (gateChgPwWrap) gateChgPwWrap.hidden = false;
          if (gateChgPwAcct && cloudState.user) {
            const disp = formatUserDisplay(cloudState.user.email);
            gateChgPwAcct.innerHTML = `<strong>${esc(disp)}</strong><div style="font-size:11px;color:#6d7b86;margin-top:2px">${esc(cloudState.user.email || "")}</div>`;
          }
        } else {
          if (gatePendingWrap) gatePendingWrap.hidden = true;
          if (gateChgPwWrap) gateChgPwWrap.hidden = true;
          if (gateLoading) gateLoading.hidden = cloudState.ready;
          if (gateFormWrap) gateFormWrap.hidden = !cloudState.ready;
        }
      }
    }

    updateNavHistoryBadge();

    const inputs = document.getElementById("ac-auth-inputs");
    const logged = document.getElementById("ac-auth-logged");
    const statusEl = document.getElementById("ac-user-status");
    const emailLabel = document.getElementById("ac-email-label");
    const roleBadge = document.getElementById("ac-role-badge");
    const bindRow = document.getElementById("ac-bind-row");
    const adminBox = document.getElementById("ac-admin-box");
    if (inputs) inputs.hidden = signedIn;
    if (logged) logged.hidden = !signedIn;
    if (statusEl) statusEl.textContent = signedIn ? "已連線登入" : (pending ? "待管理員開通" : (mustChangePw ? "需立即變更密碼" : "尚未登入"));
    if (signedIn && emailLabel) emailLabel.textContent = formatUserDisplay(cloudState.user.email);
    if (signedIn && roleBadge) {
      if (admin) {
        roleBadge.textContent = "👑 最高使用者";
        roleBadge.className = "ac-role-badge ac-role-admin";
      } else if (assistant) {
        roleBadge.textContent = "📤 助理（上傳工作／預登驗收）";
        roleBadge.className = "ac-role-badge ac-role-assistant";
      } else if (supervisor) {
        roleBadge.textContent = "👁 上級長官（全站唯讀）";
        roleBadge.className = "ac-role-badge ac-role-supervisor";
      } else {
        roleBadge.textContent = "👤 一般檢驗員";
        roleBadge.className = "ac-role-badge ac-role-inspector";
      }
    }
    if (bindRow) bindRow.hidden = !(signedIn && !assistant && !supervisor);
    if (adminBox) adminBox.hidden = !(signedIn && admin);
    populateBindSelect();
  }

  async function syncUserProfile() {
    if (!cloudState.supabase || !cloudState.user) {
      cloudState.profile = null;
      return null;
    }
    const uid = cloudState.user.id;
    const email = String(cloudState.user.email || "").trim();
    const lowerEmail = email.toLowerCase();
    const metaName = cloudState.user.user_metadata?.full_name || cloudState.user.user_metadata?.name || "";
    const provider = cloudState.user.app_metadata?.provider || "email";

    const { data, error } = await cloudState.supabase.rpc("sync_my_profile", {
      p_display_name: metaName || null,
      p_provider: provider || null
    });
    let row = Array.isArray(data) ? data[0] : data;
    if (error || !row) {
      if (error) console.warn("sync_my_profile RPC 異常，改查 user_profiles:", error.message);
      const { data: fallbackRow } = await cloudState.supabase
        .from("user_profiles")
        .select("user_id,email,role,sub_role,staff_id,staff_name,approved,must_change_password,auth_provider,display_name")
        .eq("user_id", uid)
        .maybeSingle();
      row = fallbackRow || {
        user_id: uid,
        email,
        role: ADMIN_EMAILS.includes(lowerEmail) ? "admin" : "inspector",
        sub_role: ADMIN_EMAILS.includes(lowerEmail) ? "admin" : (lowerEmail === GUEST_EMAIL ? "assistant" : "inspector"),
        approved: ADMIN_EMAILS.includes(lowerEmail) || lowerEmail === GUEST_EMAIL,
        must_change_password: false,
        auth_provider: provider,
        display_name: metaName || null
      };
    }

    if (row && row.approved === true && row.sub_role !== "assistant" && row.sub_role !== "supervisor" && row.staff_id !== "__supervisor__" && !row.staff_id && metaName) {
      const rosterData = loadJson("dispatch-roster-v2", { roster: [] });
      const matched = (rosterData.roster || []).find(s => metaName.includes(s.name) || s.name.includes(metaName));
      if (matched) {
        const { error: bindErr } = await cloudState.supabase
          .from("user_profiles")
          .update({ staff_id: matched.id, staff_name: matched.name, updated_at: new Date().toISOString() })
          .eq("user_id", uid);
        if (!bindErr) {
          row.staff_id = matched.id;
          row.staff_name = matched.name;
        }
      }
    }

    cloudState.profile = row;
    if (row?.approved && row.staff_id && row.sub_role !== "assistant" && row.sub_role !== "supervisor" && row.staff_id !== "__supervisor__") {
      localStorage.setItem("dispatch-my-staff-id", row.staff_id);
    }
    return row;
  }

  async function bindMyStaff(staffId) {
    if (!isApproved() || isAssistant() || isSupervisor()) return;
    const rosterData = loadJson("dispatch-roster-v2", { roster: [] });
    const staff = (rosterData.roster || []).find(s => s.id === staffId) || null;
    if (staffId) localStorage.setItem("dispatch-my-staff-id", staffId);
    else localStorage.removeItem("dispatch-my-staff-id");

    if (cloudState.supabase && cloudState.user) {
      const { error } = await cloudState.supabase
        .from("user_profiles")
        .update({
          staff_id: staffId || null,
          staff_name: staff ? staff.name : null,
          updated_at: new Date().toISOString()
        })
        .eq("user_id", cloudState.user.id);
      if (error) {
        setAuthMsg(`更新綁定姓名失敗：${error.message}`, true);
        return;
      }
      if (cloudState.profile) {
        cloudState.profile.staff_id = staffId || null;
        cloudState.profile.staff_name = staff ? staff.name : null;
      }
    }
    updateHeaderAndModalUI();
    notifyListeners("bind_staff");
  }

  async function pullTeamState() {
    if (!cloudState.supabase || !cloudState.user) return false;
    const [rosterRes, attRes, notesRes, accRes] = await Promise.all([
      cloudState.supabase
        .from("staff_roster")
        .select("id,name,supervisor,supervisor_cert_expiry,default_attending,default_noncritical,sort_order,active")
        .order("sort_order", { ascending: true }),
      cloudState.supabase
        .from("attendance_records")
        .select("work_date,staff_id,status_type,attending,noncritical,note"),
      cloudState.supabase
        .from("calendar_day_notes")
        .select("work_date,note"),
      cloudState.supabase
        .from("acceptance_records")
        .select("id,work_date,zone,batch,staff_name,note,created_by,created_at")
        .order("work_date", { ascending: true })
        .order("created_at", { ascending: true })
    ]);

    if (rosterRes.error || attRes.error || notesRes.error) {
      const err = rosterRes.error || attRes.error || notesRes.error;
      console.warn("讀取正規化團隊資料失敗:", err.message);
      return false;
    }

    const localRosterWrap = loadJson("dispatch-roster-v2", { roster: [], daily: {} });
    const localDayNotes = loadJson("dispatch-day-notes-v1", {});

    const allRosterRows = rosterRes.data || [];
    const mapRosterRow = r => ({
      id: r.id,
      name: r.name,
      supervisor: !!r.supervisor,
      supervisorCertExpiry: r.supervisor_cert_expiry ? String(r.supervisor_cert_expiry).slice(0, 10) : "",
      attending: !!r.default_attending,
      noncritical: !!r.default_noncritical,
      defaultAttending: !!r.default_attending,
      defaultNoncritical: !!r.default_noncritical,
      active: r.active !== false
    });
    let cloudRoster = allRosterRows.filter(r => r.active !== false).map(mapRosterRow);
    const cloudArchivedRoster = allRosterRows.filter(r => r.active === false).map(mapRosterRow);

    // 若管理員首次連線且雲端尚無人員名單，將本機資料初始化至雲端
    if (isAdmin() && !allRosterRows.length && localRosterWrap.roster?.length) {
      await pushTeamStateRoster(localRosterWrap.roster);
      cloudRoster = localRosterWrap.roster;
    }

    const cloudDaily = {};
    for (const rec of (attRes.data || [])) {
      if (!cloudDaily[rec.work_date]) cloudDaily[rec.work_date] = {};
      cloudDaily[rec.work_date][rec.staff_id] = {
        attending: !!rec.attending,
        noncritical: !!rec.noncritical,
        statusType: rec.status_type || "normal",
        note: rec.note || ""
      };
    }

    const cloudDayNotes = {};
    for (const row of (notesRes.data || [])) {
      if (row.note) cloudDayNotes[row.work_date] = row.note;
    }
    if (isAdmin() && !(notesRes.data || []).length && Object.keys(localDayNotes).length) {
      await pushTeamStateDayNotes(localDayNotes);
      Object.assign(cloudDayNotes, localDayNotes);
    }

    let changed = false;
    const nextRoster = allRosterRows.length ? cloudRoster : (localRosterWrap.roster || []);
    const nextArchivedRoster = allRosterRows.length ? cloudArchivedRoster : (localRosterWrap.archivedRoster || []);
    const nextDaily = Object.keys(cloudDaily).length
      ? { ...(localRosterWrap.daily || {}), ...cloudDaily }
      : (localRosterWrap.daily || {});
    if (allRosterRows.length || Object.keys(cloudDaily).length) {
      saveJson("dispatch-roster-v2", { roster: nextRoster, archivedRoster: nextArchivedRoster, daily: nextDaily });
      changed = true;
    }
    if ((notesRes.data || []).length || Object.keys(cloudDayNotes).length) {
      saveJson("dispatch-day-notes-v1", cloudDayNotes);
      changed = true;
    }
    if (accRes && !accRes.error) {
      const cloudAcceptance = {};
      for (const r of (accRes.data || [])) {
        if (!cloudAcceptance[r.work_date]) cloudAcceptance[r.work_date] = [];
        cloudAcceptance[r.work_date].push({
          id: r.id,
          zone: r.zone,
          batch: r.batch || "",
          staff: r.staff_name || "",
          note: r.note || "",
          createdBy: r.created_by || null
        });
      }
      saveJson("dispatch-acceptance-v1", cloudAcceptance);
      changed = true;
    }

    const supRes = await fetchSupportStaff();
    if (!supRes.error) changed = true;

    cloudState.teamStateLoaded = true;
    if (changed) {
      populateBindSelect();
      updateHeaderAndModalUI();
      notifyListeners("team_state_pulled");
    }
    return true;
  }

  async function pushTeamStateRoster(roster) {
    if (!cloudState.supabase || !cloudState.user) return { ok: false, reason: "not_logged_in" };
    if (!isAdmin()) return { ok: false, reason: "forbidden" };
    const nowIso = new Date().toISOString();
    const rows = (roster || []).map((s, idx) => ({
      id: s.id,
      name: s.name,
      supervisor: !!s.supervisor,
      supervisor_cert_expiry: /^\d{4}-\d{2}-\d{2}$/.test(String(s.supervisorCertExpiry || "").trim()) ? String(s.supervisorCertExpiry).trim() : null,
      default_attending: s.defaultAttending !== undefined ? !!s.defaultAttending : true,
      default_noncritical: s.defaultNoncritical !== undefined ? !!s.defaultNoncritical : (s.id === "staff-1"),
      sort_order: idx + 1,
      active: true,
      updated_at: nowIso
    }));
    if (rows.length) {
      const { error } = await cloudState.supabase
        .from("staff_roster")
        .upsert(rows, { onConflict: "id" });
      if (error) {
        console.warn("寫入 staff_roster 失敗:", error.message);
        return { ok: false, error: error.message };
      }
    }
    const activeIds = new Set(rows.map(r => r.id));
    const { data: existingRows } = await cloudState.supabase
      .from("staff_roster")
      .select("id")
      .eq("active", true);
    const deactivatedIds = (existingRows || []).map(r => r.id).filter(id => !activeIds.has(id));
    if (deactivatedIds.length) {
      await cloudState.supabase
        .from("staff_roster")
        .update({ active: false, updated_at: nowIso })
        .in("id", deactivatedIds);
    }
    return { ok: true };
  }

  async function pushTeamStateDayNotes(dayNotes) {
    if (!cloudState.supabase || !cloudState.user) return { ok: false, reason: "not_logged_in" };
    if (!isAdmin()) return { ok: false, reason: "forbidden" };
    const nowIso = new Date().toISOString();
    const entries = Object.entries(dayNotes || {}).filter(([, val]) => String(val || "").trim() !== "");
    if (entries.length) {
      const rows = entries.map(([workDate, note]) => ({
        work_date: workDate,
        note: String(note),
        updated_by: cloudState.user.id,
        updated_at: nowIso
      }));
      const { error } = await cloudState.supabase
        .from("calendar_day_notes")
        .upsert(rows, { onConflict: "work_date" });
      if (error) {
        console.warn("寫入 calendar_day_notes 失敗:", error.message);
        return { ok: false, error: error.message };
      }
    }
    const activeDates = new Set(entries.map(([d]) => d));
    const { data: existingDates } = await cloudState.supabase
      .from("calendar_day_notes")
      .select("work_date");
    const removedDates = (existingDates || []).map(r => r.work_date).filter(d => !activeDates.has(d));
    if (removedDates.length) {
      await cloudState.supabase
        .from("calendar_day_notes")
        .delete()
        .in("work_date", removedDates);
    }
    return { ok: true };
  }

  // 以單列 upsert 寫入每日出勤，一般檢驗員僅能寫入自己 staff_id（與資料庫 RLS 同步把關）
  async function pushDailyAttendance(dateStr, partialDayMap, defaultsMap = {}) {
    if (!cloudState.supabase || !cloudState.user) return { ok: false, reason: "not_logged_in" };
    if (isSupervisor()) return { ok: false, reason: "forbidden", error: "上級長官帳號僅供唯讀瀏覽，無法修改資料。" };
    let entries;
    if (isRestrictedInspector()) {
      const myStaffId = getMyStaffId();
      if (!myStaffId) return { ok: false, reason: "unbound_staff" };
      entries = partialDayMap && partialDayMap[myStaffId] ? [[myStaffId, partialDayMap[myStaffId]]] : [];
      if (!entries.length) return { ok: false, reason: "forbidden" };
    } else {
      entries = Object.entries(partialDayMap || {});
    }
    if (!entries.length) return { ok: true };

    const nowIso = new Date().toISOString();
    const rows = entries.map(([staffId, rec]) => ({
      work_date: dateStr,
      staff_id: staffId,
      status_type: rec?.statusType || "normal",
      attending: rec?.attending !== undefined ? !!rec.attending : true,
      noncritical: !!rec?.noncritical,
      note: rec?.note || "",
      updated_by: cloudState.user.id,
      updated_at: nowIso
    }));

    const { error } = await cloudState.supabase
      .from("attendance_records")
      .upsert(rows, { onConflict: "work_date,staff_id" });

    if (error) {
      console.warn("寫入 attendance_records 失敗:", error.message);
      return { ok: false, error: error.message };
    }

    const localWrap = loadJson("dispatch-roster-v2", { roster: [], daily: {} });
    if (!localWrap.daily) localWrap.daily = {};
    localWrap.daily[dateStr] = {
      ...(defaultsMap || {}),
      ...(localWrap.daily[dateStr] || {}),
      ...Object.fromEntries(entries)
    };
    localStorage.setItem("dispatch-roster-v2", JSON.stringify(localWrap));
    return { ok: true };
  }

  const COORD_PRESETS_STORAGE_KEY = "dispatch-coord-presets-v1";
  const DEFAULT_COORD_PRESETS = [
    { id: "preset-default-tydc", name: "桃園配電中心", code: "B3529AD41", sortOrder: 1 }
  ];

  function readLocalCoordPresets() {
    try {
      const raw = localStorage.getItem(COORD_PRESETS_STORAGE_KEY);
      if (raw === null) return DEFAULT_COORD_PRESETS.map(p => ({ ...p }));
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : DEFAULT_COORD_PRESETS.map(p => ({ ...p }));
    } catch (_) {
      return DEFAULT_COORD_PRESETS.map(p => ({ ...p }));
    }
  }

  async function fetchCoordPresets() {
    if (!cloudState.supabase || !cloudState.user || !isApproved()) {
      return { data: readLocalCoordPresets(), error: null };
    }
    const { data, error } = await cloudState.supabase
      .from("coordinate_presets")
      .select("id,name,code,sort_order,created_by,updated_at")
      .order("sort_order", { ascending: true })
      .order("updated_at", { ascending: true });
    if (error) {
      console.warn("讀取 coordinate_presets 失敗:", error.message);
      return { data: readLocalCoordPresets(), error };
    }
    const mapped = (data || []).map(r => ({
      id: r.id,
      name: String(r.name || "").trim(),
      code: String(r.code || "").trim(),
      sortOrder: Number(r.sort_order) || 0,
      createdBy: r.created_by || null,
      updatedAt: r.updated_at || null
    }));
    saveJson(COORD_PRESETS_STORAGE_KEY, mapped);
    return { data: mapped, error: null };
  }

  async function upsertCoordPreset(input = {}) {
    if (!canManageCoordPresets()) {
      return { data: null, error: { message: "僅限管理員與檢驗員可自訂常用清單。" } };
    }
    const name = String(input.name || "").trim();
    const code = String(input.code || "").trim().toUpperCase();
    if (!name || !code) {
      return { data: null, error: { message: "請填寫常用名稱與圖號或經緯度。" } };
    }

    const existingList = readLocalCoordPresets();
    const targetId = String(input.id || "").trim();
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId);
    const nowIso = new Date().toISOString();
    let savedRow = null;

    if (cloudState.supabase && cloudState.user) {
      if (isUuid) {
        const { data, error } = await cloudState.supabase
          .from("coordinate_presets")
          .update({ name, code, updated_at: nowIso })
          .eq("id", targetId)
          .select("id,name,code,sort_order,created_by,updated_at")
          .single();
        if (error) return { data: null, error };
        savedRow = {
          id: data.id,
          name: data.name,
          code: data.code,
          sortOrder: Number(data.sort_order) || 0,
          createdBy: data.created_by || null,
          updatedAt: data.updated_at || nowIso
        };
      } else {
        const nextOrder = existingList.reduce((mx, p) => Math.max(mx, Number(p.sortOrder) || 0), 0) + 1;
        const { data, error } = await cloudState.supabase
          .from("coordinate_presets")
          .insert({
            name,
            code,
            sort_order: Number.isFinite(Number(input.sortOrder)) ? Number(input.sortOrder) : nextOrder,
            created_by: cloudState.user.id,
            updated_at: nowIso
          })
          .select("id,name,code,sort_order,created_by,updated_at")
          .single();
        if (error) return { data: null, error };
        savedRow = {
          id: data.id,
          name: data.name,
          code: data.code,
          sortOrder: Number(data.sort_order) || 0,
          createdBy: data.created_by || null,
          updatedAt: data.updated_at || nowIso
        };
      }
    } else {
      const localId = targetId || `preset-local-${Date.now().toString(36)}`;
      savedRow = {
        id: localId,
        name,
        code,
        sortOrder: Number(input.sortOrder) || existingList.length + 1,
        updatedAt: nowIso
      };
    }

    const filtered = existingList.filter(p => p.id !== targetId && p.id !== savedRow.id);
    filtered.push(savedRow);
    filtered.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    saveJson(COORD_PRESETS_STORAGE_KEY, filtered);
    notifyListeners("coord_presets_updated");
    return { data: savedRow, list: filtered, error: null };
  }

  async function deleteCoordPreset(id) {
    if (!canManageCoordPresets()) {
      return { error: { message: "僅限管理員與檢驗員可修改常用清單。" } };
    }
    const targetId = String(id || "").trim();
    if (!targetId) return { error: { message: "缺少常用項目識別碼。" } };
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId);

    if (cloudState.supabase && cloudState.user && isUuid) {
      const { error } = await cloudState.supabase
        .from("coordinate_presets")
        .delete()
        .eq("id", targetId);
      if (error) return { error };
    }

    const nextList = readLocalCoordPresets().filter(p => p.id !== targetId);
    saveJson(COORD_PRESETS_STORAGE_KEY, nextList);
    notifyListeners("coord_presets_updated");
    return { list: nextList, error: null };
  }

  const ANNOUNCEMENTS_STORAGE_KEY = "dispatch-announcements-v1";

  function sortAnnouncementsList(list) {
    return [...(Array.isArray(list) ? list : [])].sort((a, b) => {
      const pinDiff = (b?.pinned ? 1 : 0) - (a?.pinned ? 1 : 0);
      if (pinDiff !== 0) return pinDiff;
      const ad = String(a?.meetingDate || "").trim();
      const bd = String(b?.meetingDate || "").trim();
      if (ad !== bd) {
        if (!ad) return 1;
        if (!bd) return -1;
        return bd.localeCompare(ad);
      }
      const ac = String(a?.createdAt || "");
      const bc = String(b?.createdAt || "");
      if (ac !== bc) return bc.localeCompare(ac);
      return String(b?.updatedAt || "").localeCompare(String(a?.updatedAt || ""));
    });
  }

  function mapAnnouncementRow(r) {
    return {
      id: r.id,
      title: String(r.title || "").trim(),
      category: String(r.category || "開會紀錄").trim() || "開會紀錄",
      meetingDate: r.meeting_date ? String(r.meeting_date).slice(0, 10) : "",
      tags: String(r.tags || "").trim(),
      content: String(r.content || ""),
      pinned: Boolean(r.pinned),
      createdBy: r.created_by || null,
      createdByName: String(r.created_by_name || "").trim(),
      createdAt: r.created_at || "",
      updatedAt: r.updated_at || ""
    };
  }

  function readLocalAnnouncements() {
    return sortAnnouncementsList(loadJson(ANNOUNCEMENTS_STORAGE_KEY, []));
  }

  async function fetchAnnouncements() {
    if (isAssistant()) {
      return { data: [], error: { message: "僅限檢驗員與管理員可使用常用功能。" } };
    }
    if (!cloudState.supabase || !cloudState.user || !isApproved()) {
      return { data: readLocalAnnouncements(), error: null };
    }
    const { data, error } = await cloudState.supabase
      .from("announcements")
      .select("id,title,category,meeting_date,tags,content,pinned,created_by,created_by_name,created_at,updated_at")
      .order("pinned", { ascending: false })
      .order("meeting_date", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });
    if (error) {
      console.warn("讀取 announcements 失敗:", error.message);
      return { data: readLocalAnnouncements(), error };
    }
    const mapped = sortAnnouncementsList((data || []).map(mapAnnouncementRow));
    saveJson(ANNOUNCEMENTS_STORAGE_KEY, mapped);
    return { data: mapped, error: null };
  }

  async function upsertAnnouncement(input = {}) {
    if (!isAdmin()) {
      return { data: null, error: { message: "僅限管理員可發布或編輯公告。" } };
    }
    const title = String(input.title || "").trim();
    const category = String(input.category || "開會紀錄").trim() || "開會紀錄";
    const meetingDateRaw = String(input.meetingDate || "").trim();
    const meetingDate = /^\d{4}-\d{2}-\d{2}$/.test(meetingDateRaw) ? meetingDateRaw : null;
    const tags = String(input.tags || "").trim();
    const content = String(input.content || "").trim();
    const pinned = Boolean(input.pinned);

    if (!title || !content) {
      return { data: null, error: { message: "請填寫公告標題與內容。" } };
    }

    const existingList = readLocalAnnouncements();
    const targetId = String(input.id || "").trim();
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId);
    const nowIso = new Date().toISOString();
    const authorName = getMyStaffName() || cloudState.profile?.display_name || formatUserDisplay(cloudState.user?.email) || "管理員";
    let savedRow = null;

    if (cloudState.supabase && cloudState.user) {
      if (isUuid) {
        const { data, error } = await cloudState.supabase
          .from("announcements")
          .update({
            title,
            category,
            meeting_date: meetingDate,
            tags,
            content,
            pinned,
            updated_at: nowIso
          })
          .eq("id", targetId)
          .select("id,title,category,meeting_date,tags,content,pinned,created_by,created_by_name,created_at,updated_at")
          .single();
        if (error) return { data: null, error };
        savedRow = mapAnnouncementRow(data);
      } else {
        const { data, error } = await cloudState.supabase
          .from("announcements")
          .insert({
            title,
            category,
            meeting_date: meetingDate,
            tags,
            content,
            pinned,
            created_by: cloudState.user.id,
            created_by_name: authorName,
            created_at: nowIso,
            updated_at: nowIso
          })
          .select("id,title,category,meeting_date,tags,content,pinned,created_by,created_by_name,created_at,updated_at")
          .single();
        if (error) return { data: null, error };
        savedRow = mapAnnouncementRow(data);
      }
    } else {
      const existingItem = existingList.find(a => a.id === targetId);
      const localId = targetId || `ann-local-${Date.now().toString(36)}`;
      savedRow = {
        id: localId,
        title,
        category,
        meetingDate: meetingDate || "",
        tags,
        content,
        pinned,
        createdBy: existingItem?.createdBy || cloudState.user?.id || null,
        createdByName: existingItem?.createdByName || authorName,
        createdAt: existingItem?.createdAt || nowIso,
        updatedAt: nowIso
      };
    }

    const nextList = sortAnnouncementsList([
      ...existingList.filter(a => a.id !== targetId && a.id !== savedRow.id),
      savedRow
    ]);
    saveJson(ANNOUNCEMENTS_STORAGE_KEY, nextList);
    notifyListeners("announcements_updated");
    return { data: savedRow, list: nextList, error: null };
  }

  async function deleteAnnouncement(id) {
    if (!isAdmin()) {
      return { error: { message: "僅限管理員可刪除公告。" } };
    }
    const targetId = String(id || "").trim();
    if (!targetId) return { error: { message: "缺少公告識別碼。" } };
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId);

    if (cloudState.supabase && cloudState.user && isUuid) {
      const { error } = await cloudState.supabase
        .from("announcements")
        .delete()
        .eq("id", targetId);
      if (error) return { error };
    }

    const nextList = sortAnnouncementsList(readLocalAnnouncements().filter(a => a.id !== targetId));
    saveJson(ANNOUNCEMENTS_STORAGE_KEY, nextList);
    notifyListeners("announcements_updated");
    return { list: nextList, error: null };
  }

  const SUPPORT_STAFF_STORAGE_KEY = "dispatch-support-staff-v1";
  const DEFAULT_SUPPORT_STAFF = [
    { id: "support-1", name: "柯善偉", sortOrder: 1, active: true },
    { id: "support-2", name: "鄭豐耀", sortOrder: 2, active: true },
    { id: "support-3", name: "鄭鼎耀", sortOrder: 3, active: true },
    { id: "support-4", name: "蕭智璋", sortOrder: 4, active: true }
  ];

  function normalizeSupportList(rows) {
    return [...(Array.isArray(rows) ? rows : [])]
      .filter(r => r && r.id && String(r.name || "").trim())
      .map((r, i) => ({
        id: String(r.id),
        name: String(r.name || "").trim(),
        sortOrder: Number.isFinite(Number(r.sortOrder)) ? Number(r.sortOrder) : (i + 1),
        active: r.active !== false
      }))
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0) || a.name.localeCompare(b.name, "zh-Hant"));
  }

  function readLocalSupportStaff() {
    try {
      const raw = localStorage.getItem(SUPPORT_STAFF_STORAGE_KEY);
      if (raw === null) {
        return { active: DEFAULT_SUPPORT_STAFF.map(s => ({ ...s })), archived: [] };
      }
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        return {
          active: normalizeSupportList(parsed.active || []).map(s => ({ ...s, active: true })),
          archived: normalizeSupportList(parsed.archived || []).map(s => ({ ...s, active: false }))
        };
      }
    } catch (_) {}
    return { active: DEFAULT_SUPPORT_STAFF.map(s => ({ ...s })), archived: [] };
  }

  function getSupportStaff() {
    return readLocalSupportStaff();
  }

  async function fetchSupportStaff() {
    if (!cloudState.supabase || !cloudState.user || !isApproved()) {
      return { ...readLocalSupportStaff(), error: null };
    }
    const { data, error } = await cloudState.supabase
      .from("support_staff")
      .select("id,name,sort_order,active,created_at,updated_at")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) {
      console.warn("讀取 support_staff 失敗:", error.message);
      return { ...readLocalSupportStaff(), error };
    }
    const rows = data || [];
    if (!rows.length) {
      return { ...readLocalSupportStaff(), error: null };
    }
    const mapped = rows.map((r, idx) => ({
      id: r.id,
      name: String(r.name || "").trim(),
      sortOrder: Number.isFinite(Number(r.sort_order)) ? Number(r.sort_order) : (idx + 1),
      active: r.active !== false
    }));
    const wrap = {
      active: normalizeSupportList(mapped.filter(s => s.active)).map(s => ({ ...s, active: true })),
      archived: normalizeSupportList(mapped.filter(s => !s.active)).map(s => ({ ...s, active: false }))
    };
    saveJson(SUPPORT_STAFF_STORAGE_KEY, wrap);
    return { ...wrap, error: null };
  }

  async function addSupportStaff(rawName) {
    if (!isAdmin()) {
      return { data: null, error: { message: "僅限管理員可管理彈性人力名單。" } };
    }
    const name = String(rawName || "").trim();
    if (!name) {
      return { data: null, error: { message: "請輸入彈性支援人員姓名。" } };
    }
    const cur = readLocalSupportStaff();
    if (cur.active.some(s => s.name === name)) {
      return { data: null, error: { message: `「${name}」已在彈性支援名單中。` } };
    }
    const reactivate = cur.archived.find(s => s.name === name);
    const nextSort = Math.max(
      0,
      ...cur.active.map(s => s.sortOrder || 0),
      ...cur.archived.map(s => s.sortOrder || 0)
    ) + 1;
    const targetId = reactivate ? reactivate.id : `support-${Date.now().toString(36)}`;
    const sortOrder = reactivate ? (reactivate.sortOrder || nextSort) : nextSort;
    const nowIso = new Date().toISOString();
    let savedItem = { id: targetId, name, sortOrder, active: true };

    if (cloudState.supabase && cloudState.user) {
      const { data, error } = await cloudState.supabase
        .from("support_staff")
        .upsert({
          id: targetId,
          name,
          sort_order: sortOrder,
          active: true,
          created_by: cloudState.user.id,
          updated_at: nowIso
        }, { onConflict: "id" })
        .select("id,name,sort_order,active")
        .single();
      if (error) return { data: null, error };
      savedItem = {
        id: data.id,
        name: String(data.name || name).trim(),
        sortOrder: Number.isFinite(Number(data.sort_order)) ? Number(data.sort_order) : sortOrder,
        active: data.active !== false
      };
    }

    const nextWrap = {
      active: normalizeSupportList([...cur.active.filter(s => s.id !== savedItem.id), savedItem]).map(s => ({ ...s, active: true })),
      archived: normalizeSupportList(cur.archived.filter(s => s.id !== savedItem.id)).map(s => ({ ...s, active: false }))
    };
    saveJson(SUPPORT_STAFF_STORAGE_KEY, nextWrap);
    notifyListeners("support_staff_updated");
    return { data: savedItem, ...nextWrap, error: null };
  }

  async function removeSupportStaff(id) {
    if (!isAdmin()) {
      return { error: { message: "僅限管理員可管理彈性人力名單。" } };
    }
    const targetId = String(id || "").trim();
    if (!targetId) {
      return { error: { message: "缺少彈性人員識別碼。" } };
    }
    const cur = readLocalSupportStaff();
    const target = cur.active.find(s => s.id === targetId) || cur.archived.find(s => s.id === targetId);
    const nowIso = new Date().toISOString();

    if (cloudState.supabase && cloudState.user) {
      const { error } = await cloudState.supabase
        .from("support_staff")
        .update({ active: false, updated_at: nowIso })
        .eq("id", targetId);
      if (error) return { error };
    }

    const archivedEntry = target
      ? { ...target, active: false }
      : null;
    const nextArchived = archivedEntry
      ? [...cur.archived.filter(s => s.id !== targetId), archivedEntry]
      : cur.archived;
    const nextWrap = {
      active: normalizeSupportList(cur.active.filter(s => s.id !== targetId)).map(s => ({ ...s, active: true })),
      archived: normalizeSupportList(nextArchived).map(s => ({ ...s, active: false }))
    };
    saveJson(SUPPORT_STAFF_STORAGE_KEY, nextWrap);
    notifyListeners("support_staff_updated");
    return { ...nextWrap, error: null };
  }

  const OVERTIME_ROTATION_STORAGE_KEY = "dispatch-overtime-rotation-v1";
  const DEFAULT_OVERTIME_ROTATION = {
    id: "default",
    cycleLabel: "12月19日",
    sinceLabel: "20251220起統計",
    members: [
      { name: "張德忠", count: 25 },
      { name: "羅俊麟", count: 21 },
      { name: "黃偉均", count: 19 },
      { name: "吳東穎", count: 24 },
      { name: "楊捷先", count: 24 },
      { name: "陳宗偉", count: 22 },
      { name: "余中仁", count: 23 },
      { name: "許文愷", count: 1 }
    ],
    lastOrder: ["許文愷", "陳宗偉", "黃偉均", "楊捷先", "羅俊麟", "余中仁", "張德忠", "吳東穎"],
    lastWorked: { "許文愷": true, "陳宗偉": true, "楊捷先": true, "羅俊麟": true, "余中仁": true },
    currentOrder: ["黃偉均", "張德忠", "吳東穎", "許文愷", "陳宗偉", "楊捷先", "羅俊麟", "余中仁"],
    pendingWorked: {},
    history: [],
    updatedAt: "2026-12-15T12:11:00Z",
    updatedByName: ""
  };

  function normalizeOvertimeRotation(raw) {
    const src = (raw && typeof raw === "object") ? raw : {};
    const rawMembers = Array.isArray(src.members) ? src.members : DEFAULT_OVERTIME_ROTATION.members;
    const seen = new Set();
    const members = [];
    for (const m of rawMembers) {
      const name = String(m?.name || "").trim();
      if (!name || seen.has(name)) continue;
      seen.add(name);
      const num = Number(m?.count);
      members.push({ name, count: Number.isFinite(num) && num >= 0 ? Math.floor(num) : 0 });
    }
    const memberSet = new Set(members.map(m => m.name));
    const normOrder = (arr, fallback) => {
      const list = Array.isArray(arr) ? arr : fallback;
      const out = [];
      const used = new Set();
      for (const n of list) {
        const name = String(n || "").trim();
        if (!name || used.has(name) || !memberSet.has(name)) continue;
        used.add(name);
        out.push(name);
      }
      for (const m of members) {
        if (!used.has(m.name)) {
          used.add(m.name);
          out.push(m.name);
        }
      }
      return out;
    };
    const normFlagMap = obj => {
      const out = {};
      if (obj && typeof obj === "object" && !Array.isArray(obj)) {
        for (const [k, v] of Object.entries(obj)) {
          const name = String(k || "").trim();
          if (v && memberSet.has(name)) out[name] = true;
        }
      }
      return out;
    };
    const currentOrder = normOrder(src.currentOrder ?? src.current_order, DEFAULT_OVERTIME_ROTATION.currentOrder);
    const lastOrderRaw = Array.isArray(src.lastOrder ?? src.last_order) ? (src.lastOrder ?? src.last_order) : DEFAULT_OVERTIME_ROTATION.lastOrder;
    const lastOrder = [];
    const lastSeen = new Set();
    for (const n of lastOrderRaw) {
      const name = String(n || "").trim();
      if (name && !lastSeen.has(name)) {
        lastSeen.add(name);
        lastOrder.push(name);
      }
    }
    const rawLastWorked = src.lastWorked ?? src.last_worked;
    const lastWorked = {};
    if (rawLastWorked && typeof rawLastWorked === "object" && !Array.isArray(rawLastWorked)) {
      for (const [k, v] of Object.entries(rawLastWorked)) {
        const name = String(k || "").trim();
        if (v && name) lastWorked[name] = true;
      }
    }
    const pendingWorked = normFlagMap(src.pendingWorked ?? src.pending_worked);
    const history = Array.isArray(src.history) ? src.history.slice(0, 60) : [];
    return {
      id: "default",
      cycleLabel: String(src.cycleLabel ?? src.cycle_label ?? DEFAULT_OVERTIME_ROTATION.cycleLabel).trim() || DEFAULT_OVERTIME_ROTATION.cycleLabel,
      sinceLabel: String(src.sinceLabel ?? src.since_label ?? DEFAULT_OVERTIME_ROTATION.sinceLabel).trim() || DEFAULT_OVERTIME_ROTATION.sinceLabel,
      members,
      currentOrder,
      lastOrder,
      lastWorked,
      pendingWorked,
      history,
      updatedAt: String(src.updatedAt ?? src.updated_at ?? DEFAULT_OVERTIME_ROTATION.updatedAt),
      updatedByName: String(src.updatedByName ?? src.updated_by_name ?? "").trim()
    };
  }

  function readLocalOvertimeRotation() {
    try {
      const raw = localStorage.getItem(OVERTIME_ROTATION_STORAGE_KEY);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return normalizeOvertimeRotation(parsed);
        }
      }
    } catch (_) {}
    return normalizeOvertimeRotation(DEFAULT_OVERTIME_ROTATION);
  }

  async function fetchOvertimeRotation() {
    if (isAssistant()) {
      return { data: null, error: { message: "僅限檢驗員與管理員可使用加班順序。" } };
    }
    if (!cloudState.supabase || !cloudState.user || !isApproved()) {
      return { data: readLocalOvertimeRotation(), error: null };
    }
    const { data, error } = await cloudState.supabase
      .from("overtime_rotation")
      .select("id,cycle_label,since_label,members,current_order,last_order,last_worked,pending_worked,history,updated_by_name,updated_at")
      .eq("id", "default")
      .maybeSingle();
    if (error) {
      console.warn("讀取 overtime_rotation 失敗:", error.message);
      return { data: readLocalOvertimeRotation(), error };
    }
    const normalized = data ? normalizeOvertimeRotation(data) : normalizeOvertimeRotation(DEFAULT_OVERTIME_ROTATION);
    saveJson(OVERTIME_ROTATION_STORAGE_KEY, normalized);
    return { data: normalized, error: null };
  }

  async function saveOvertimeRotation(nextState) {
    if (!isAdmin()) {
      return { data: null, error: { message: "僅限管理員可更新加班順序。" } };
    }
    const nowIso = new Date().toISOString();
    const updaterName = getMyStaffName() || cloudState.profile?.display_name || formatUserDisplay(cloudState.user?.email) || "管理員";
    const normalized = normalizeOvertimeRotation({
      ...(nextState || {}),
      updatedAt: nowIso,
      updatedByName: updaterName
    });
    if (cloudState.supabase && cloudState.user) {
      const { data, error } = await cloudState.supabase
        .from("overtime_rotation")
        .upsert({
          id: "default",
          cycle_label: normalized.cycleLabel,
          since_label: normalized.sinceLabel,
          members: normalized.members,
          current_order: normalized.currentOrder,
          last_order: normalized.lastOrder,
          last_worked: normalized.lastWorked,
          pending_worked: normalized.pendingWorked,
          history: normalized.history,
          updated_by: cloudState.user.id,
          updated_by_name: updaterName,
          updated_at: nowIso
        }, { onConflict: "id" })
        .select("id,cycle_label,since_label,members,current_order,last_order,last_worked,pending_worked,history,updated_by_name,updated_at")
        .single();
      if (error) return { data: null, error };
      const saved = normalizeOvertimeRotation(data);
      saveJson(OVERTIME_ROTATION_STORAGE_KEY, saved);
      notifyListeners("overtime_updated");
      return { data: saved, error: null };
    }
    saveJson(OVERTIME_ROTATION_STORAGE_KEY, normalized);
    notifyListeners("overtime_updated");
    return { data: normalized, error: null };
  }

  async function saveWorkNoteRow(workDate, teamKey, note) {
    if (!cloudState.supabase || !cloudState.user) return { error: { message: "請先登入 Supabase。" } };
    if (isSupervisor()) return { error: { message: "上級長官帳號僅供唯讀瀏覽，無法修改資料。" } };
    if (!workDate || !teamKey) return { error: { message: "缺少日期或工班識別鍵。" } };
    return cloudState.supabase
      .from("daily_work_notes")
      .upsert({
        work_date: workDate,
        team_key: teamKey,
        note: String(note || ""),
        updated_by: cloudState.user.id,
        updated_at: new Date().toISOString()
      }, { onConflict: "work_date,team_key" });
  }

  async function addAcceptanceRow(workDate, rec) {
    if (!cloudState.supabase || !cloudState.user) return { data: null, error: { message: "請先登入 Supabase。" } };
    if (isSupervisor()) return { data: null, error: { message: "上級長官帳號僅供唯讀瀏覽，無法修改資料。" } };
    return cloudState.supabase
      .from("acceptance_records")
      .insert({
        work_date: workDate,
        zone: rec?.zone || "",
        batch: rec?.batch || "",
        staff_name: rec?.staff || "",
        note: rec?.note || "",
        created_by: cloudState.user.id
      })
      .select()
      .single();
  }

  async function deleteAcceptanceRow(id) {
    if (!cloudState.supabase || !cloudState.user) return { error: { message: "請先登入 Supabase。" } };
    if (isSupervisor()) return { error: { message: "上級長官帳號僅供唯讀瀏覽，無法修改資料。" } };
    if (!id) return { error: null };
    return cloudState.supabase
      .from("acceptance_records")
      .delete()
      .eq("id", id);
  }

  async function fetchAcceptanceRecords(options = {}) {
    if (!cloudState.supabase || !cloudState.user) {
      return { data: [], error: { message: "請先登入 Supabase。" } };
    }
    let query = cloudState.supabase
      .from("acceptance_records")
      .select("id,work_date,zone,batch,staff_name,note,created_by,created_at");
    if (options.workDate) {
      query = query.eq("work_date", options.workDate);
    } else if (options.fromDate) {
      query = query.gte("work_date", options.fromDate);
    }
    const { data, error } = await query
      .order("work_date", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) {
      return { data: [], error };
    }
    const rows = (data || []).map(r => ({
      id: r.id,
      workDate: r.work_date,
      zone: r.zone,
      batch: r.batch || "",
      staff: r.staff_name || "",
      note: r.note || "",
      createdBy: r.created_by || null
    }));

    const toLocalItem = r => ({
      id: r.id,
      zone: r.zone,
      batch: r.batch,
      staff: r.staff,
      note: r.note,
      createdBy: r.createdBy
    });
    const am = loadJson("dispatch-acceptance-v1", {});
    if (options.workDate) {
      am[options.workDate] = rows.map(toLocalItem);
    } else {
      for (const k of Object.keys(am)) {
        if (!options.fromDate || k >= options.fromDate) delete am[k];
      }
      for (const r of rows) {
        if (!am[r.workDate]) am[r.workDate] = [];
        am[r.workDate].push(toLocalItem(r));
      }
    }
    saveJson("dispatch-acceptance-v1", am);
    return { data: rows, error: null };
  }

  async function saveTeamDispatchHistory(workDate, firstStaff, payload) {
    if (!cloudState.supabase || !cloudState.user) {
      return { error: { message: "請先登入 Supabase。" } };
    }
    if (isSupervisor()) {
      return { error: { message: "上級長官帳號僅供唯讀瀏覽，無法修改資料。" } };
    }
    const nowIso = new Date().toISOString();

    if (isAdmin()) {
      const manualDay = payload?.manualAssignments?.[workDate] ?? payload?.manualAssignments ?? {};
      const { error: dispErr } = await cloudState.supabase
        .from("daily_dispatches")
        .upsert({
          work_date: workDate,
          first_staff: firstStaff,
          filename: payload?.filename || "",
          weather: payload?.weather || "晴",
          proximity_km: payload?.proximityKm ?? 10,
          coordinates: payload?.coordinates || { matched: 0, decoded: 0, total: 0, available: false },
          jobs: payload?.jobs || [],
          assignments: payload?.assignments || {},
          manual_assignments: manualDay,
          updated_by: cloudState.user.id,
          updated_at: nowIso
        }, { onConflict: "work_date" });
      if (dispErr) return { error: dispErr };
    }

    const noteEntries = Object.entries(payload?.workNotes || {});
    if (noteEntries.length) {
      const noteRows = noteEntries.map(([teamKey, noteVal]) => ({
        work_date: workDate,
        team_key: teamKey,
        note: String(noteVal || ""),
        updated_by: cloudState.user.id,
        updated_at: nowIso
      }));
      const { error: noteErr } = await cloudState.supabase
        .from("daily_work_notes")
        .upsert(noteRows, { onConflict: "work_date,team_key" });
      if (noteErr) return { error: noteErr };
    }

    const acceptanceList = Array.isArray(payload?.acceptance) ? payload.acceptance : [];
    const missingIndexes = [];
    const toInsert = [];
    acceptanceList.forEach((rec, idx) => {
      if (!rec?.id && rec?.zone) {
        missingIndexes.push(idx);
        toInsert.push({
          work_date: workDate,
          zone: rec.zone,
          batch: rec.batch || "",
          staff_name: rec.staff || "",
          note: rec.note || "",
          created_by: cloudState.user.id
        });
      }
    });
    if (toInsert.length) {
      const { data: insertedRows, error: accErr } = await cloudState.supabase
        .from("acceptance_records")
        .insert(toInsert)
        .select();
      if (accErr) return { error: accErr };
      if (Array.isArray(insertedRows) && insertedRows.length) {
        const am = loadJson("dispatch-acceptance-v1", {});
        const localList = am[workDate] || acceptanceList;
        missingIndexes.forEach((origIdx, i) => {
          if (insertedRows[i]?.id && localList[origIdx]) {
            localList[origIdx].id = insertedRows[i].id;
          }
        });
        am[workDate] = localList;
        saveJson("dispatch-acceptance-v1", am);
      }
    }

    await refreshCloudHistory();
    return { error: null };
  }

  function getDispatchAssignmentStats(jobs, assignments) {
    const assignMap = (assignments && typeof assignments === "object") ? assignments : {};
    const jobList = Array.isArray(jobs) ? jobs : [];
    if (jobList.length) {
      const teamKeys = [...new Set(jobList.map(j => `${j.contract}|||${j.crew}`))];
      const totalTeams = teamKeys.length;
      const assignedTeams = teamKeys.filter(k => Boolean(assignMap[k]?.staffId)).length;
      return {
        totalTeams,
        assignedTeams,
        anyAssigned: assignedTeams > 0,
        fullyAssigned: totalTeams > 0 && assignedTeams === totalTeams
      };
    }
    const vals = Object.values(assignMap);
    const totalTeams = vals.length;
    const assignedTeams = vals.filter(a => Boolean(a && a.staffId)).length;
    return {
      totalTeams,
      assignedTeams,
      anyAssigned: assignedTeams > 0,
      fullyAssigned: totalTeams > 0 && assignedTeams === totalTeams
    };
  }

  function isFullyAssigned(jobs, assignments) {
    return getDispatchAssignmentStats(jobs, assignments).fullyAssigned;
  }

  function hasAssignedStaff(assignments, jobs) {
    if (Array.isArray(jobs)) {
      return isFullyAssigned(jobs, assignments);
    }
    if (!assignments || typeof assignments !== "object") return false;
    return Object.values(assignments).some(a => a && a.staffId);
  }

  async function savePreUploadedWork(filename, allJobs, coordinates) {
    if (!cloudState.supabase || !cloudState.user) {
      return { error: { message: "請先登入雲端帳號後再上傳儲存。" }, savedDates: [] };
    }
    if (!canUploadWork()) {
      return { error: { message: "僅限助理或最高使用者上傳施工資料。" }, savedDates: [] };
    }
    const grouped = new Map();
    for (const job of (allJobs || [])) {
      if (!job?.date) continue;
      if (!grouped.has(job.date)) grouped.set(job.date, []);
      grouped.get(job.date).push(job);
    }
    const dates = [...grouped.keys()].sort();
    if (!dates.length) {
      return { error: { message: "檔案中沒有可用的施工日期資料。" }, savedDates: [] };
    }

    const nowIso = new Date().toISOString();
    const coordObj = coordinates || { matched: 0, decoded: 0, total: 0, available: false };

    const rawRows = dates.map(workDate => ({
      work_date: workDate,
      filename: filename || "預先上傳施工資料",
      coordinates: coordObj,
      jobs: grouped.get(workDate),
      uploaded_by: cloudState.user.id,
      updated_at: nowIso
    }));

    const { error } = await cloudState.supabase
      .from("raw_work_uploads")
      .upsert(rawRows, { onConflict: "work_date" });
    if (error) {
      return { error, savedDates: [] };
    }

    // 智慧合併（三段式）：讀取既有 daily_dispatches（含預先建立工作與指派）及 daily_work_notes 進行合併
    const [{ data: existingDispatches }, { data: existingNotes }] = await Promise.all([
      cloudState.supabase
        .from("daily_dispatches")
        .select("work_date,first_staff,weather,proximity_km,jobs,assignments,manual_assignments")
        .in("work_date", dates),
      cloudState.supabase
        .from("daily_work_notes")
        .select("work_date,team_key,note")
        .in("work_date", dates)
    ]);
    const dispByDate = new Map((existingDispatches || []).map(r => [r.work_date, r]));
    const notesByDate = new Map();
    for (const n of (existingNotes || [])) {
      if (!notesByDate.has(n.work_date)) notesByDate.set(n.work_date, {});
      if (n.note !== null && n.note !== undefined) notesByDate.get(n.work_date)[n.team_key] = n.note;
    }

    const rosterWrap = loadJson("dispatch-roster-v2", { roster: [], archivedRoster: [], daily: {} });
    const localRoster = rosterWrap.roster || [];
    const localArchivedRoster = rosterWrap.archivedRoster || [];
    const allDailyWork = loadJson("dispatch-daily-work-v1", {});
    const allCache = loadJson("dispatch-session-cache-v1", {});
    const allManual = loadJson("dispatch-manual-v1", {});
    const allNotes = loadJson("dispatch-work-notes-v1", {});

    for (const row of rawRows) {
      const disp = dispByDate.get(row.work_date);
      const dayNotes = { ...(allNotes[row.work_date] || {}), ...(notesByDate.get(row.work_date) || {}) };
      const merged = mergePreCreatedWithRaw({
        rawJobs: row.jobs,
        dispJobs: disp?.jobs || [],
        assignments: disp?.assignments || {},
        manualAssignments: disp?.manual_assignments || {},
        workNotes: dayNotes
      });

      allManual[row.work_date] = merged.manualAssignments;
      allNotes[row.work_date] = merged.workNotes;
      allDailyWork[row.work_date] = {
        date: row.work_date,
        filename: row.filename,
        firstStaff: disp?.first_staff || "",
        updatedAt: nowIso,
        items: buildDailyWorkItemsFromPayload({ jobs: merged.jobs, assignments: merged.assignments }, localRoster, localArchivedRoster)
      };
      allCache[row.work_date] = {
        date: row.work_date,
        filename: row.filename,
        firstStaff: disp?.first_staff || "",
        proximityKm: Number(disp?.proximity_km) || 10,
        coordinates: coordObj,
        jobs: merged.jobs,
        assignments: merged.assignments
      };

      if (isAdmin() && disp && merged.didAutoAbsorb) {
        await cloudState.supabase
          .from("daily_dispatches")
          .upsert({
            work_date: row.work_date,
            first_staff: disp.first_staff || (localRoster[0]?.id || "staff-1"),
            filename: row.filename,
            weather: disp.weather || "晴",
            proximity_km: Number(disp.proximity_km) || 10,
            coordinates: coordObj,
            jobs: merged.jobs,
            assignments: merged.assignments,
            manual_assignments: merged.manualAssignments,
            updated_by: cloudState.user.id,
            updated_at: nowIso
          }, { onConflict: "work_date" });
        const migratedEntries = Object.entries(merged.migratedNotes || {});
        if (migratedEntries.length) {
          await cloudState.supabase
            .from("daily_work_notes")
            .upsert(migratedEntries.map(([tk, nv]) => ({
              work_date: row.work_date,
              team_key: tk,
              note: String(nv || ""),
              updated_by: cloudState.user.id,
              updated_at: nowIso
            })), { onConflict: "work_date,team_key" });
        }
      }
    }
    saveJson("dispatch-manual-v1", allManual);
    saveJson("dispatch-work-notes-v1", allNotes);
    saveJson("dispatch-daily-work-v1", allDailyWork);
    saveJson("dispatch-session-cache-v1", allCache);

    await refreshCloudHistory();
    notifyListeners("preupload_saved");
    return { error: null, savedDates: dates };
  }

  async function deleteCloudDispatch(workDate) {
    if (!cloudState.supabase || !cloudState.user) {
      return { error: { message: "請先登入 Supabase。" } };
    }
    if (!isAdmin()) {
      return { error: { message: "僅限最高使用者可移除雲端日期紀錄。" } };
    }
    const [rawDel, dispDel] = await Promise.all([
      cloudState.supabase.from("raw_work_uploads").delete().eq("work_date", workDate),
      cloudState.supabase.from("daily_dispatches").delete().eq("work_date", workDate)
    ]);
    const err = rawDel.error || dispDel.error;
    if (err) return { error: err };

    const allDailyWork = loadJson("dispatch-daily-work-v1", {});
    delete allDailyWork[workDate];
    localStorage.setItem("dispatch-daily-work-v1", JSON.stringify(allDailyWork));

    const allCache = loadJson("dispatch-session-cache-v1", {});
    delete allCache[workDate];
    localStorage.setItem("dispatch-session-cache-v1", JSON.stringify(allCache));

    if (localStorage.getItem("dispatch-active-date-v1") === workDate) {
      localStorage.removeItem("dispatch-active-date-v1");
    }

    await refreshCloudHistory();
    notifyListeners("dispatch_deleted");
    return { error: null };
  }

  function renderModalHistoryList(rows = []) {
    const list = document.getElementById("ac-history-list");
    if (!list) return;
    if (!isLoggedIn()) {
      list.innerHTML = '<div class="ac-history-empty">請先登入系統帳號，以讀取團隊雲端派工紀錄。</div>';
      return;
    }
    if (!rows.length) {
      list.innerHTML = '<div class="ac-history-empty">目前雲端尚無已儲存的派工或預存紀錄。</div>';
      return;
    }
    const admin = isAdmin();
    list.innerHTML = rows.map(row => {
      const jobsCount = row.payload?.jobs?.length || 0;
      const stats = row.assignmentStats || getDispatchAssignmentStats(row.payload?.jobs, row.payload?.assignments);
      const crewCount = stats.totalTeams;
      let badgeHtml;
      if (row.preOnly) {
        const sub = stats.fullyAssigned ? "（已預派）" : (stats.assignedTeams > 0 ? `（預派 ${stats.assignedTeams}/${stats.totalTeams}）` : "");
        badgeHtml = `<span class="ac-history-badge" style="background:#eef2ff;color:#4338ca">📝 管理員預建${sub}</span>`;
      } else if (row.needsAlignCount > 0) {
        badgeHtml = `<span class="ac-history-badge" style="background:#fef3c7;color:#92400e">🔗 待對齊（${row.needsAlignCount}）</span>`;
      } else if (stats.fullyAssigned) {
        badgeHtml = '<span class="ac-history-badge">✓ 已排工</span>';
      } else if (stats.assignedTeams > 0) {
        badgeHtml = `<span class="ac-history-badge" style="background:#fef3c7;color:#92400e">⏳ 待指派（已派 ${stats.assignedTeams}/${stats.totalTeams}）</span>`;
      } else {
        badgeHtml = '<span class="ac-history-badge" style="background:#fef3c7;color:#92400e">⏳ 待指派（已預存）</span>';
      }
      const timeStr = new Date(row.updated_at).toLocaleString("zh-TW", { hour12: false });
      const dispatchLink = admin
        ? `<a class="ac-btn" href="index.html?date=${encodeURIComponent(row.work_date)}" style="text-decoration:none">前往派工</a>`
        : "";
      return `
        <div class="ac-history-item">
          <div>
            <div class="ac-history-date">${esc(rocDate(row.work_date))} ${badgeHtml}</div>
            <div class="ac-history-meta">更新：${esc(timeStr)}${jobsCount ? ` · ${jobsCount} 筆案件` : ""}${crewCount ? ` · ${crewCount} 組工作` : ""}</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">
            ${dispatchLink}
            <button class="ac-btn primary" type="button" data-ac-load-date="${esc(row.work_date)}">查看每日工作</button>
          </div>
        </div>
      `;
    }).join("");
  }

  async function refreshCloudHistory() {
    if (!cloudState.supabase || !cloudState.user) {
      cloudState.historyRows = [];
      renderModalHistoryList([]);
      notifyListeners("history_updated");
      return [];
    }
    const listEl = document.getElementById("ac-history-list");
    if (listEl && !listEl.querySelector(".ac-history-item")) {
      listEl.innerHTML = '<div class="ac-history-empty">正在讀取雲端歷史紀錄…</div>';
    }
    const [rawRes, dispRes] = await Promise.all([
      cloudState.supabase
        .from("raw_work_uploads")
        .select("work_date,filename,jobs,updated_at")
        .order("work_date", { ascending: false }),
      cloudState.supabase
        .from("daily_dispatches")
        .select("work_date,first_staff,filename,weather,jobs,assignments,updated_at")
        .order("work_date", { ascending: false })
    ]);

    if (rawRes.error && dispRes.error) {
      const err = rawRes.error || dispRes.error;
      setAuthMsg(`讀取歷史紀錄失敗：${err.message}。請確認已在 Supabase 建立正規化資料表。`, true);
      if (listEl) listEl.innerHTML = `<div class="ac-history-empty" style="color:#b42318">讀取失敗：${esc(err.message)}</div>`;
      return [];
    }

    const rawByDate = new Map((rawRes.data || []).map(r => [r.work_date, r]));
    const dispByDate = new Map((dispRes.data || []).map(r => [r.work_date, r]));
    const allDates = [...new Set([...rawByDate.keys(), ...dispByDate.keys()])].sort((a, b) => b.localeCompare(a));

    const mapped = allDates.map(workDate => {
      const rawRow = rawByDate.get(workDate);
      const dispRow = dispByDate.get(workDate);
      const merged = mergePreCreatedWithRaw({
        rawJobs: rawRow?.jobs || [],
        dispJobs: dispRow?.jobs || [],
        assignments: dispRow?.assignments || {}
      });
      const assignmentStats = getDispatchAssignmentStats(merged.jobs, merged.assignments);
      const updatedAt = [rawRow?.updated_at, dispRow?.updated_at].filter(Boolean).sort().pop() || new Date().toISOString();
      return {
        work_date: workDate,
        first_staff: dispRow?.first_staff || "",
        updated_at: updatedAt,
        assigned: assignmentStats.fullyAssigned,
        assignmentStats,
        preOnly: merged.preOnly,
        hasRawUpload: merged.hasRawUpload,
        needsAlignCount: merged.needsAlignCount,
        payload: {
          filename: rawRow?.filename || dispRow?.filename || "",
          weather: dispRow?.weather || "晴",
          jobs: merged.jobs,
          assignments: merged.assignments
        }
      };
    });

    cloudState.historyRows = mapped;
    renderModalHistoryList(mapped);
    const roleLabel = isAdmin() ? "最高使用者" : (isAssistant() ? "助理（僅上傳工作）" : "檢驗員");
    setAuthMsg(`已登入 ${formatUserDisplay(cloudState.user.email)}（${roleLabel}），雲端共有 ${mapped.length} 筆每日紀錄。`);
    notifyListeners("history_updated");
    return mapped;
  }

  async function loadCloudDispatch(workDate, options = {}) {
    if (!cloudState.supabase || !cloudState.user || !workDate) return null;
    setAuthMsg(`正在讀取 ${rocDate(workDate)} 雲端資料…`);

    const [rawRes, dispRes, notesRes, accRes, attRes] = await Promise.all([
      cloudState.supabase
        .from("raw_work_uploads")
        .select("work_date,filename,coordinates,jobs,updated_at")
        .eq("work_date", workDate)
        .maybeSingle(),
      cloudState.supabase
        .from("daily_dispatches")
        .select("work_date,first_staff,filename,weather,proximity_km,coordinates,jobs,assignments,manual_assignments,updated_at")
        .eq("work_date", workDate)
        .maybeSingle(),
      cloudState.supabase
        .from("daily_work_notes")
        .select("team_key,note")
        .eq("work_date", workDate),
      cloudState.supabase
        .from("acceptance_records")
        .select("id,zone,batch,staff_name,note,created_by,created_at")
        .eq("work_date", workDate)
        .order("created_at", { ascending: true }),
      cloudState.supabase
        .from("attendance_records")
        .select("staff_id,status_type,attending,noncritical,note")
        .eq("work_date", workDate)
    ]);

    const raw = rawRes.data;
    const dispatch = dispRes.data;
    const hasExtraRecords = !!(accRes.data?.length || notesRes.data?.length || attRes.data?.length);
    if ((rawRes.error && dispRes.error) || (!raw && !dispatch && !hasExtraRecords)) {
      setAuthMsg(`讀取失敗：${(rawRes.error || dispRes.error)?.message || "找不到該日紀錄"}`, true);
      return null;
    }

    const existingRosterWrap = loadJson("dispatch-roster-v2", { roster: [], archivedRoster: [], daily: {} });
    let mergedRoster = existingRosterWrap.roster || [];
    let mergedArchivedRoster = existingRosterWrap.archivedRoster || [];
    if (!mergedRoster.length) {
      const { data: rosterRows } = await cloudState.supabase
        .from("staff_roster")
        .select("id,name,supervisor,default_attending,default_noncritical,sort_order,active")
        .order("sort_order", { ascending: true });
      const mapRow = r => ({
        id: r.id,
        name: r.name,
        supervisor: !!r.supervisor,
        attending: !!r.default_attending,
        noncritical: !!r.default_noncritical,
        defaultAttending: !!r.default_attending,
        defaultNoncritical: !!r.default_noncritical,
        active: r.active !== false
      });
      mergedRoster = (rosterRows || []).filter(r => r.active !== false).map(mapRow);
      mergedArchivedRoster = (rosterRows || []).filter(r => r.active === false).map(mapRow);
    }

    const mergedDaily = { ...(existingRosterWrap.daily || {}) };
    if (attRes.data?.length) {
      const dayAtt = {};
      for (const rec of attRes.data) {
        dayAtt[rec.staff_id] = {
          attending: !!rec.attending,
          noncritical: !!rec.noncritical,
          statusType: rec.status_type || "normal",
          note: rec.note || ""
        };
      }
      mergedDaily[workDate] = dayAtt;
    }
    saveJson("dispatch-roster-v2", { roster: mergedRoster, archivedRoster: mergedArchivedRoster, daily: mergedDaily });

    const dayWorkNotes = {};
    for (const r of (notesRes.data || [])) {
      if (r.note !== null && r.note !== undefined) dayWorkNotes[r.team_key] = r.note;
    }

    const merged = mergePreCreatedWithRaw({
      rawJobs: raw?.jobs || [],
      dispJobs: dispatch?.jobs || [],
      assignments: dispatch?.assignments || {},
      manualAssignments: dispatch?.manual_assignments || {},
      workNotes: dayWorkNotes
    });

    const existingManual = loadJson("dispatch-manual-v1", {});
    existingManual[workDate] = merged.manualAssignments;
    saveJson("dispatch-manual-v1", existingManual);

    const wm = loadJson("dispatch-weather-v1", {});
    wm[workDate] = dispatch?.weather || "晴";
    saveJson("dispatch-weather-v1", wm);

    const am = loadJson("dispatch-acceptance-v1", {});
    am[workDate] = (accRes.data || []).map(r => ({
      id: r.id,
      zone: r.zone,
      batch: r.batch || "",
      staff: r.staff_name || "",
      note: r.note || "",
      createdBy: r.created_by || null
    }));
    saveJson("dispatch-acceptance-v1", am);

    const wn = loadJson("dispatch-work-notes-v1", {});
    wn[workDate] = merged.workNotes;
    saveJson("dispatch-work-notes-v1", wn);

    const useRawJobs = !!(raw?.jobs?.length);
    const payloadShape = {
      filename: (useRawJobs ? raw.filename : dispatch?.filename) || raw?.filename || dispatch?.filename || "雲端歷史紀錄",
      jobs: merged.jobs,
      assignments: merged.assignments,
      roster: mergedRoster,
      proximityKm: Number(dispatch?.proximity_km) || 10,
      coordinates: (useRawJobs ? raw.coordinates : dispatch?.coordinates) || { matched: 0, decoded: 0, total: 0, available: false }
    };
    const mergedUpdatedAt = [raw?.updated_at, dispatch?.updated_at].filter(Boolean).sort().pop() || new Date().toISOString();

    if (raw || dispatch) {
      const allDailyWork = loadJson("dispatch-daily-work-v1", {});
      allDailyWork[workDate] = {
        date: workDate,
        filename: payloadShape.filename,
        firstStaff: dispatch?.first_staff || "",
        updatedAt: mergedUpdatedAt,
        items: buildDailyWorkItemsFromPayload(payloadShape, mergedRoster, mergedArchivedRoster)
      };
      saveJson("dispatch-daily-work-v1", allDailyWork);

      const allCache = loadJson("dispatch-session-cache-v1", {});
      allCache[workDate] = {
        date: workDate,
        filename: payloadShape.filename,
        firstStaff: dispatch?.first_staff || "",
        proximityKm: payloadShape.proximityKm,
        coordinates: payloadShape.coordinates,
        jobs: payloadShape.jobs,
        assignments: payloadShape.assignments
      };
      saveJson("dispatch-session-cache-v1", allCache);

      // 管理員開啟該日時，若偵測到第一段自動補齊，背景同步寫回 daily_dispatches / daily_work_notes
      if (isAdmin() && merged.didAutoAbsorb) {
        const nowSync = new Date().toISOString();
        cloudState.supabase
          .from("daily_dispatches")
          .upsert({
            work_date: workDate,
            first_staff: dispatch?.first_staff || (mergedRoster[0]?.id || "staff-1"),
            filename: payloadShape.filename,
            weather: wm[workDate] || "晴",
            proximity_km: payloadShape.proximityKm,
            coordinates: payloadShape.coordinates,
            jobs: merged.jobs,
            assignments: merged.assignments,
            manual_assignments: merged.manualAssignments,
            updated_by: cloudState.user.id,
            updated_at: nowSync
          }, { onConflict: "work_date" })
          .then(() => {});
        const migratedEntries = Object.entries(merged.migratedNotes || {});
        if (migratedEntries.length) {
          cloudState.supabase
            .from("daily_work_notes")
            .upsert(migratedEntries.map(([tk, nv]) => ({
              work_date: workDate,
              team_key: tk,
              note: String(nv || ""),
              updated_by: cloudState.user.id,
              updated_at: nowSync
            })), { onConflict: "work_date,team_key" })
            .then(() => {});
        }
      }
    }
    try { localStorage.setItem("dispatch-active-date-v1", workDate); } catch (_) {}

    closeModal();
    if (options.redirect !== false) {
      location.href = `daily.html?date=${encodeURIComponent(workDate)}`;
    } else {
      notifyListeners("dispatch_loaded");
    }
    return {
      work_date: workDate,
      first_staff: dispatch?.first_staff || "",
      updated_at: mergedUpdatedAt,
      payload: payloadShape
    };
  }

  function readDayStateForPreCreate(workDate) {
    const allCache = loadJson("dispatch-session-cache-v1", {});
    const cached = allCache[workDate];
    const allDailyWork = loadJson("dispatch-daily-work-v1", {});
    const dayWork = allDailyWork[workDate];
    const histRow = (cloudState.historyRows || []).find(r => r.work_date === workDate);
    const manualAll = loadJson("dispatch-manual-v1", {});
    const dayManual = { ...(manualAll[workDate] || {}) };
    const workNotesAll = loadJson("dispatch-work-notes-v1", {});
    const dayNotes = { ...(workNotesAll[workDate] || {}) };
    const weatherMap = loadJson("dispatch-weather-v1", {});
    const accMap = loadJson("dispatch-acceptance-v1", {});
    const rosterWrap = loadJson("dispatch-roster-v2", { roster: [], archivedRoster: [], daily: {} });

    let jobs = cached?.jobs?.length
      ? cached.jobs.map(j => ({ ...j }))
      : (histRow?.payload?.jobs?.length ? histRow.payload.jobs.map(j => ({ ...j })) : []);
    const assignments = { ...(cached?.assignments || histRow?.payload?.assignments || {}) };

    if (!jobs.length && dayWork?.items?.length) {
      jobs = dayWork.items.map(it => ({
        date: workDate,
        department: "",
        jobNo: `SNAP-${it.order || 1}`,
        contractor: it.preCreated ? "預先建立" : "",
        contract: it.contract,
        crew: it.crew,
        foreman: (it.foremen || [])[0] || "",
        foremanRaw: (it.foremen || [])[0] || "",
        time: (it.times || [])[0] || "",
        description: (it.fullDescriptions || it.descriptions || [])[0] || "",
        workSummary: (it.descriptions || [])[0] || "",
        location: (it.locations || [])[0] || "",
        gridCodes: extractAndDecodeGridCodes((it.fullDescriptions || [])[0] || "", (it.locations || [])[0] || ""),
        preCreated: !!it.preCreated,
        hasExplicitCrew: !!it.hasExplicitCrew,
        keepStandalone: !!it.keepStandalone
      }));
    }
    if (dayWork?.items?.length) {
      for (const it of dayWork.items) {
        const tk = `${it.contract}|||${it.crew}`;
        if (!assignments[tk] && it.staffId) {
          assignments[tk] = { staffId: it.staffId, staffName: it.staffName || null, manual: !!it.manual };
        }
      }
    }

    return {
      cached,
      dayWork,
      histRow,
      roster: rosterWrap.roster || [],
      archivedRoster: rosterWrap.archivedRoster || [],
      daily: rosterWrap.daily || {},
      jobs,
      assignments,
      dayManual,
      dayNotes,
      weather: weatherMap[workDate] || "晴",
      acceptance: accMap[workDate] || [],
      firstStaff: cached?.firstStaff || dayWork?.firstStaff || histRow?.first_staff || (rosterWrap.roster?.[0]?.id || "staff-1"),
      filename: cached?.filename || dayWork?.filename || histRow?.payload?.filename || "管理員預先建立",
      proximityKm: Number(cached?.proximityKm) || 10,
      coordinates: cached?.coordinates || { matched: 0, decoded: 0, total: 0, available: false }
    };
  }

  async function persistPreCreateDayState(workDate, snapshot, merged, extraNoteOps = {}) {
    const nowIso = new Date().toISOString();
    const allManual = loadJson("dispatch-manual-v1", {});
    allManual[workDate] = merged.manualAssignments;
    saveJson("dispatch-manual-v1", allManual);

    const allNotes = loadJson("dispatch-work-notes-v1", {});
    allNotes[workDate] = merged.workNotes;
    saveJson("dispatch-work-notes-v1", allNotes);

    const allDailyWork = loadJson("dispatch-daily-work-v1", {});
    allDailyWork[workDate] = {
      date: workDate,
      filename: snapshot.filename,
      firstStaff: snapshot.firstStaff,
      updatedAt: nowIso,
      items: buildDailyWorkItemsFromPayload({ jobs: merged.jobs, assignments: merged.assignments, roster: snapshot.roster }, snapshot.roster, snapshot.archivedRoster)
    };
    saveJson("dispatch-daily-work-v1", allDailyWork);

    const allCache = loadJson("dispatch-session-cache-v1", {});
    allCache[workDate] = {
      date: workDate,
      filename: snapshot.filename,
      firstStaff: snapshot.firstStaff,
      proximityKm: snapshot.proximityKm,
      coordinates: snapshot.coordinates,
      jobs: merged.jobs,
      assignments: merged.assignments
    };
    saveJson("dispatch-session-cache-v1", allCache);

    const stats = getDispatchAssignmentStats(merged.jobs, merged.assignments);
    const nextHistRow = {
      work_date: workDate,
      first_staff: snapshot.firstStaff,
      updated_at: nowIso,
      assigned: stats.fullyAssigned,
      assignmentStats: stats,
      preOnly: merged.preOnly,
      hasRawUpload: merged.hasRawUpload,
      needsAlignCount: merged.needsAlignCount,
      payload: {
        filename: snapshot.filename,
        weather: snapshot.weather,
        jobs: merged.jobs,
        assignments: merged.assignments
      }
    };
    const nextRows = (cloudState.historyRows || []).filter(r => r.work_date !== workDate);
    nextRows.push(nextHistRow);
    nextRows.sort((a, b) => b.work_date.localeCompare(a.work_date));
    cloudState.historyRows = nextRows;

    if (cloudState.supabase && cloudState.user) {
      if (extraNoteOps.deleteTeamKey) {
        await cloudState.supabase
          .from("daily_work_notes")
          .delete()
          .eq("work_date", workDate)
          .eq("team_key", extraNoteOps.deleteTeamKey);
      }
      const payload = {
        version: 1,
        filename: snapshot.filename,
        jobs: merged.jobs,
        roster: snapshot.roster,
        daily: { [workDate]: snapshot.daily[workDate] || {} },
        manualAssignments: { [workDate]: merged.manualAssignments },
        assignments: merged.assignments,
        coordinates: snapshot.coordinates,
        proximityKm: snapshot.proximityKm,
        weather: snapshot.weather,
        acceptance: snapshot.acceptance,
        workNotes: merged.workNotes
      };
      const res = await saveTeamDispatchHistory(workDate, snapshot.firstStaff, payload);
      if (res?.error) return res;
    }

    notifyListeners("precreate_updated");
    return { error: null, merged };
  }

  async function upsertPreCreatedJob(workDate, input = {}) {
    if (!isAdmin()) return { error: { message: "僅限最高使用者可預先建立或編輯工作。" } };
    if (!workDate) return { error: { message: "請指定施工日期。" } };

    const contract = String(input.contract || "").trim();
    const description = String(input.description || "").trim();
    const time = String(input.time || "08:00–17:00").trim() || "08:00–17:00";
    const location = String(input.location || "").trim();
    const foreman = String(input.foreman || "").trim();
    const note = String(input.note || "").trim();
    const staffId = String(input.staffId || "").trim() || null;
    const explicitCrew = String(input.crew || "").trim();
    const keepStandalone = !!input.keepStandalone;
    const editTeamKey = String(input.editTeamKey || "").trim();

    if (!contract) return { error: { message: "請選擇或填寫施工工區／契約。" } };
    if (!description) return { error: { message: "請輸入工作內容。" } };

    const snap = readDayStateForPreCreate(workDate);
    const supportWrap = readLocalSupportStaff();
    const staffObj = staffId
      ? (snap.roster.find(s => s.id === staffId) || (supportWrap.active || []).find(s => s.id === staffId) || null)
      : null;

    let nextJobs = snap.jobs.map(j => ({ ...j }));
    const nextAssignments = { ...snap.assignments };
    const nextManual = { ...snap.dayManual };
    const nextNotes = { ...snap.dayNotes };

    let oldJobNo = "";
    let removedKey = "";
    if (editTeamKey) {
      const existing = nextJobs.find(j => j.preCreated && `${j.contract}|||${j.crew}` === editTeamKey);
      oldJobNo = existing?.jobNo || "";
      nextJobs = nextJobs.filter(j => !(j.preCreated && `${j.contract}|||${j.crew}` === editTeamKey));
      removedKey = editTeamKey;
    }

    let crew = explicitCrew;
    if (!crew) {
      const usedCrews = new Set(nextJobs.filter(j => j.contract === contract).map(j => j.crew));
      let n = 1;
      while (usedCrews.has(`預建班-${n}`)) n++;
      crew = `預建班-${n}`;
    }
    const newTeamKey = `${contract}|||${crew}`;

    const newJob = {
      date: workDate,
      department: "",
      jobNo: oldJobNo || `PRE-${Date.now().toString(36).toUpperCase()}`,
      contractor: "預先建立",
      contract,
      crew,
      foreman,
      foremanRaw: foreman,
      time,
      description,
      workSummary: cleanWorkSummary(description),
      location,
      gridCodes: extractAndDecodeGridCodes(description, location),
      preCreated: true,
      hasExplicitCrew: !!explicitCrew,
      keepStandalone
    };
    nextJobs.push(newJob);

    const wasCancelled = Boolean(
      (removedKey ? nextAssignments[removedKey]?.cancelled : false)
      || nextAssignments[newTeamKey]?.cancelled
    );
    if (removedKey && removedKey !== newTeamKey) {
      delete nextAssignments[removedKey];
      delete nextManual[removedKey];
      delete nextNotes[removedKey];
    }

    if (staffId && staffObj) {
      nextAssignments[newTeamKey] = {
        staffId: staffObj.id,
        staffName: staffObj.name,
        manual: true,
        ...(wasCancelled ? { cancelled: true } : {})
      };
      nextManual[newTeamKey] = staffObj.id;
    } else if (wasCancelled) {
      nextAssignments[newTeamKey] = { staffId: null, staffName: null, manual: false, cancelled: true };
      delete nextManual[newTeamKey];
    } else {
      delete nextAssignments[newTeamKey];
      delete nextManual[newTeamKey];
    }

    let deleteNoteKey = removedKey && removedKey !== newTeamKey ? removedKey : "";
    if (note) {
      nextNotes[newTeamKey] = note;
    } else {
      delete nextNotes[newTeamKey];
      if (!deleteNoteKey) deleteNoteKey = newTeamKey;
    }

    const merged = mergePreCreatedWithRaw({
      rawJobs: nextJobs.filter(j => !j.preCreated),
      dispJobs: nextJobs.filter(j => j.preCreated),
      assignments: nextAssignments,
      manualAssignments: nextManual,
      workNotes: nextNotes
    });

    return persistPreCreateDayState(workDate, snap, merged, { deleteTeamKey: deleteNoteKey || undefined });
  }

  async function deletePreCreatedTeam(workDate, preTeamKey) {
    if (!isAdmin()) return { error: { message: "僅限最高使用者可移除預先建立工作。" } };
    if (!workDate || !preTeamKey) return { error: { message: "缺少日期或預建工組。" } };

    const snap = readDayStateForPreCreate(workDate);
    const nextJobs = snap.jobs.filter(j => !(j.preCreated && `${j.contract}|||${j.crew}` === preTeamKey));
    const nextAssignments = { ...snap.assignments };
    const nextManual = { ...snap.dayManual };
    const nextNotes = { ...snap.dayNotes };
    delete nextAssignments[preTeamKey];
    delete nextManual[preTeamKey];
    delete nextNotes[preTeamKey];

    if (!nextJobs.length && !snap.histRow?.hasRawUpload) {
      const allDailyWork = loadJson("dispatch-daily-work-v1", {});
      delete allDailyWork[workDate];
      saveJson("dispatch-daily-work-v1", allDailyWork);
      const allCache = loadJson("dispatch-session-cache-v1", {});
      delete allCache[workDate];
      saveJson("dispatch-session-cache-v1", allCache);
      const allManual = loadJson("dispatch-manual-v1", {});
      delete allManual[workDate];
      saveJson("dispatch-manual-v1", allManual);
      const allNotes = loadJson("dispatch-work-notes-v1", {});
      if (allNotes[workDate]) {
        delete allNotes[workDate][preTeamKey];
        saveJson("dispatch-work-notes-v1", allNotes);
      }
      cloudState.historyRows = (cloudState.historyRows || []).filter(r => r.work_date !== workDate);
      if (cloudState.supabase && cloudState.user) {
        await cloudState.supabase.from("daily_work_notes").delete().eq("work_date", workDate).eq("team_key", preTeamKey);
        const delRes = await deleteCloudDispatch(workDate);
        if (delRes?.error) return delRes;
      }
      notifyListeners("precreate_updated");
      return { error: null };
    }

    const merged = mergePreCreatedWithRaw({
      rawJobs: nextJobs.filter(j => !j.preCreated),
      dispJobs: nextJobs.filter(j => j.preCreated),
      assignments: nextAssignments,
      manualAssignments: nextManual,
      workNotes: nextNotes
    });

    return persistPreCreateDayState(workDate, snap, merged, { deleteTeamKey: preTeamKey });
  }

  async function deleteCloudWorkItem(workDate, options = {}) {
    if (!isAdmin()) return { error: { message: "僅限最高使用者可從雲端刪除工作資料。" } };
    const teamKey = String(options?.teamKey || "").trim();
    const jobSig = String(options?.jobSig || "").trim();
    const looseSig = String(options?.looseSig || "").trim();
    if (!workDate || !teamKey) {
      return { error: { message: "缺少日期或工作班識別資訊。" } };
    }
    if (!cloudState.supabase || !cloudState.user) {
      return { error: { message: "請先登入並連線 Supabase 後再執行雲端刪除。" } };
    }

    const [rawRes, dispRes, notesRes] = await Promise.all([
      cloudState.supabase
        .from("raw_work_uploads")
        .select("work_date,filename,coordinates,jobs,updated_at")
        .eq("work_date", workDate)
        .maybeSingle(),
      cloudState.supabase
        .from("daily_dispatches")
        .select("work_date,first_staff,filename,weather,proximity_km,coordinates,jobs,assignments,manual_assignments,updated_at")
        .eq("work_date", workDate)
        .maybeSingle(),
      cloudState.supabase
        .from("daily_work_notes")
        .select("team_key,note")
        .eq("work_date", workDate)
    ]);

    if (rawRes.error || dispRes.error) {
      return { error: rawRes.error || dispRes.error };
    }

    const rawRow = rawRes.data || null;
    const dispRow = dispRes.data || null;
    if (!rawRow && !dispRow) {
      return { error: { message: "在雲端找不到該日的工作紀錄。" } };
    }

    const removeFromJobList = (list) => {
      const arr = disambiguateJobsByForeman(Array.isArray(list) ? list.filter(Boolean) : []);
      if (!jobSig) {
        const filtered = arr.filter(j => `${j.contract}|||${j.crew}` !== teamKey && j.absorbedByTeamKey !== teamKey);
        return { jobs: filtered, removedCount: arr.length - filtered.length };
      }
      let targetIdx = arr.findIndex(j => `${j.contract}|||${j.crew}` === teamKey && buildJobSignature(j) === jobSig);
      if (targetIdx < 0 && looseSig) {
        targetIdx = arr.findIndex(j => `${j.contract}|||${j.crew}` === teamKey && buildJobLooseSignature(j) === looseSig);
      }
      if (targetIdx < 0) {
        return { jobs: arr.map(j => ({ ...j })), removedCount: 0 };
      }
      return {
        jobs: arr.filter((_, i) => i !== targetIdx).map(j => ({ ...j })),
        removedCount: 1
      };
    };

    const rawFiltered = removeFromJobList(rawRow?.jobs);
    const dispFiltered = removeFromJobList(dispRow?.jobs);
    if (rawFiltered.removedCount + dispFiltered.removedCount === 0) {
      return { error: { message: "在雲端找不到對應的工作項目，請重新整理後再試。" } };
    }

    const dayNotes = {};
    if (Array.isArray(notesRes.data)) {
      for (const n of notesRes.data) {
        if (n.note !== null && n.note !== undefined) dayNotes[n.team_key] = n.note;
      }
    } else {
      Object.assign(dayNotes, loadJson("dispatch-work-notes-v1", {})[workDate] || {});
    }

    const merged = mergePreCreatedWithRaw({
      rawJobs: rawFiltered.jobs,
      dispJobs: dispFiltered.jobs,
      assignments: dispRow?.assignments || {},
      manualAssignments: dispRow?.manual_assignments || {},
      workNotes: dayNotes
    });

    const teamStillHasJobs = merged.jobs.some(j => `${j.contract}|||${j.crew}` === teamKey);
    if (!teamStillHasJobs) {
      delete merged.assignments[teamKey];
      delete merged.manualAssignments[teamKey];
      delete merged.workNotes[teamKey];
    }

    const nowIso = new Date().toISOString();
    if (rawRow) {
      if (!rawFiltered.jobs.length) {
        const { error } = await cloudState.supabase
          .from("raw_work_uploads")
          .delete()
          .eq("work_date", workDate);
        if (error) return { error };
      } else {
        const { error } = await cloudState.supabase
          .from("raw_work_uploads")
          .update({
            jobs: rawFiltered.jobs,
            coordinates: recomputeCoordinatesSummary(rawFiltered.jobs, rawRow.coordinates),
            updated_at: nowIso
          })
          .eq("work_date", workDate);
        if (error) return { error };
      }
    }

    if (dispRow) {
      if (!merged.jobs.length) {
        const { error } = await cloudState.supabase
          .from("daily_dispatches")
          .delete()
          .eq("work_date", workDate);
        if (error) return { error };
      } else {
        const { error } = await cloudState.supabase
          .from("daily_dispatches")
          .update({
            jobs: merged.jobs,
            assignments: merged.assignments,
            manual_assignments: merged.manualAssignments,
            coordinates: recomputeCoordinatesSummary(merged.jobs, dispRow.coordinates),
            updated_by: cloudState.user.id,
            updated_at: nowIso
          })
          .eq("work_date", workDate);
        if (error) return { error };
      }
    }

    if (!teamStillHasJobs) {
      const { error: noteDelErr } = await cloudState.supabase
        .from("daily_work_notes")
        .delete()
        .eq("work_date", workDate)
        .eq("team_key", teamKey);
      if (noteDelErr) return { error: noteDelErr };
    }

    const rosterWrap = loadJson("dispatch-roster-v2", { roster: [], archivedRoster: [], daily: {} });
    const allDailyWork = loadJson("dispatch-daily-work-v1", {});
    const allCache = loadJson("dispatch-session-cache-v1", {});
    const allManual = loadJson("dispatch-manual-v1", {});
    const allNotes = loadJson("dispatch-work-notes-v1", {});

    if (!merged.jobs.length) {
      delete allDailyWork[workDate];
      delete allCache[workDate];
      delete allManual[workDate];
      if (allNotes[workDate]) {
        delete allNotes[workDate][teamKey];
        if (!Object.keys(allNotes[workDate]).length) delete allNotes[workDate];
      }
    } else {
      const cached = allCache[workDate];
      const nextCoords = recomputeCoordinatesSummary(merged.jobs, dispRow?.coordinates || rawRow?.coordinates || cached?.coordinates);
      const filename = rawRow?.filename || dispRow?.filename || cached?.filename || allDailyWork[workDate]?.filename || "雲端歷史紀錄";
      const firstStaff = dispRow?.first_staff || cached?.firstStaff || allDailyWork[workDate]?.firstStaff || "";
      allManual[workDate] = merged.manualAssignments;
      allNotes[workDate] = merged.workNotes;
      allDailyWork[workDate] = {
        date: workDate,
        filename,
        firstStaff,
        updatedAt: nowIso,
        items: buildDailyWorkItemsFromPayload(
          { jobs: merged.jobs, assignments: merged.assignments, roster: rosterWrap.roster || [] },
          rosterWrap.roster || [],
          rosterWrap.archivedRoster || []
        )
      };
      allCache[workDate] = {
        date: workDate,
        filename,
        firstStaff,
        proximityKm: Number(dispRow?.proximity_km) || Number(cached?.proximityKm) || 10,
        coordinates: nextCoords,
        jobs: merged.jobs,
        assignments: merged.assignments
      };
    }

    saveJson("dispatch-manual-v1", allManual);
    saveJson("dispatch-work-notes-v1", allNotes);
    saveJson("dispatch-daily-work-v1", allDailyWork);
    saveJson("dispatch-session-cache-v1", allCache);

    await refreshCloudHistory();
    notifyListeners("work_item_deleted");
    return { error: null, teamRemoved: !teamStillHasJobs, dayEmpty: !merged.jobs.length };
  }

  async function alignPreCreatedTeam(workDate, preTeamKey, targetTeamKey) {
    if (!isAdmin()) return { error: { message: "僅限最高使用者可對齊預建工作。" } };
    if (!workDate || !preTeamKey || !targetTeamKey) return { error: { message: "缺少必要對齊參數。" } };

    const snap = readDayStateForPreCreate(workDate);
    let nextJobs = snap.jobs.map(j => ({ ...j }));
    const nextAssignments = { ...snap.assignments };
    const nextManual = { ...snap.dayManual };
    const nextNotes = { ...snap.dayNotes };

    if (targetTeamKey === "__standalone__") {
      nextJobs = nextJobs.map(j => (
        j.preCreated && `${j.contract}|||${j.crew}` === preTeamKey
          ? { ...j, keepStandalone: true }
          : j
      ));
      const merged = mergePreCreatedWithRaw({
        rawJobs: nextJobs.filter(j => !j.preCreated),
        dispJobs: nextJobs.filter(j => j.preCreated),
        assignments: nextAssignments,
        manualAssignments: nextManual,
        workNotes: nextNotes
      });
      return persistPreCreateDayState(workDate, snap, merged);
    }

    const preJobs = nextJobs.filter(j => j.preCreated && `${j.contract}|||${j.crew}` === preTeamKey);
    if (!preJobs.length) return { error: { message: "找不到對應的預建工作組。" } };

    const absorbedInfo = {
      fromTeamKey: preTeamKey,
      fromCrew: preJobs[0].crew,
      preDescriptions: [...new Set(preJobs.map(j => String(j.description || j.workSummary || "").trim()).filter(Boolean))],
      preLocations: [...new Set(preJobs.map(j => String(j.location || "").trim()).filter(Boolean))],
      preTimes: [...new Set(preJobs.map(j => String(j.time || "").trim()).filter(Boolean))]
    };

    nextJobs = nextJobs
      .filter(j => !(j.preCreated && `${j.contract}|||${j.crew}` === preTeamKey))
      .map(j => (`${j.contract}|||${j.crew}` === targetTeamKey ? { ...j, absorbedPre: absorbedInfo } : j));

    if (nextAssignments[preTeamKey]?.staffId && !nextAssignments[targetTeamKey]?.staffId) {
      nextAssignments[targetTeamKey] = { ...nextAssignments[preTeamKey], manual: true };
    }
    if (nextManual[preTeamKey] && !nextManual[targetTeamKey]) {
      nextManual[targetTeamKey] = nextManual[preTeamKey];
    }
    delete nextAssignments[preTeamKey];
    delete nextManual[preTeamKey];

    if (nextNotes[preTeamKey] && !nextNotes[targetTeamKey]) {
      nextNotes[targetTeamKey] = nextNotes[preTeamKey];
    }
    delete nextNotes[preTeamKey];

    const merged = mergePreCreatedWithRaw({
      rawJobs: nextJobs.filter(j => !j.preCreated),
      dispJobs: nextJobs.filter(j => j.preCreated),
      assignments: nextAssignments,
      manualAssignments: nextManual,
      workNotes: nextNotes
    });

    return persistPreCreateDayState(workDate, snap, merged, { deleteTeamKey: preTeamKey });
  }

  async function refreshAdminUsersList() {
    const listEl = document.getElementById("ac-user-list");
    const pendingSection = document.getElementById("ac-pending-section");
    const pendingListEl = document.getElementById("ac-pending-list");
    const pendingCountLabel = document.getElementById("ac-pending-count-label");
    const preListEl = document.getElementById("ac-preapproved-list");
    if (!listEl || !cloudState.supabase || !isAdmin()) return;

    const [usersRes, preRes] = await Promise.all([
      cloudState.supabase
        .from("user_profiles")
        .select("user_id,email,role,sub_role,staff_id,staff_name,approved,must_change_password,auth_provider,display_name,approved_at,updated_at")
        .order("updated_at", { ascending: false }),
      cloudState.supabase
        .from("preapproved_users")
        .select("email,role,sub_role,staff_id,staff_name,created_at")
        .is("claimed_at", null)
        .order("created_at", { ascending: false })
    ]);

    if (usersRes.error) {
      listEl.innerHTML = `<div style="font-size:11px;color:#b42318">無法讀取帳號清單：${esc(usersRes.error.message)}</div>`;
      return;
    }

    const rosterData = loadJson("dispatch-roster-v2", { roster: [], archivedRoster: [] });
    const roster = rosterData.roster || [];
    const archivedRoster = rosterData.archivedRoster || [];
    const allUsers = usersRes.data || [];
    const pendingUsers = allUsers.filter(u => !u.approved);
    const activeUsers = allUsers.filter(u => !!u.approved);

    cloudState.pendingUsersCount = pendingUsers.length;
    updateNavHistoryBadge();

    if (pendingSection && pendingListEl) {
      pendingSection.hidden = pendingUsers.length === 0;
      if (pendingCountLabel) pendingCountLabel.textContent = String(pendingUsers.length);
      pendingListEl.innerHTML = pendingUsers.map(u => {
        const providerTag = u.auth_provider === "azure"
          ? '<span class="ac-provider-tag ms">Microsoft</span>'
          : '<span class="ac-provider-tag pw">Email</span>';
        const dispName = String(u.display_name || "").trim();
        const guessedStaff = (!u.staff_id && dispName)
          ? (roster.find(s => dispName.includes(s.name) || s.name.includes(dispName))?.id || "")
          : (u.staff_id || "");
        const currentSubRole = u.sub_role || u.role || "inspector";
        return `
          <div class="ac-user-row is-pending">
            <div>
              <strong>${esc(dispName || formatUserDisplay(u.email))}</strong>${providerTag}
              <div style="font-size:10px;color:#6d7b86">${esc(u.email)} · 申請待核准</div>
            </div>
            <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap">
              <select data-pending-role="${esc(u.user_id)}">
                <option value="inspector"${currentSubRole === "inspector" ? " selected" : ""}>檢驗員</option>
                <option value="assistant"${currentSubRole === "assistant" ? " selected" : ""}>助理（僅上傳工作）</option>
                <option value="supervisor"${currentSubRole === "supervisor" ? " selected" : ""}>上級長官（全站唯讀）</option>
                <option value="admin"${currentSubRole === "admin" ? " selected" : ""}>管理員</option>
              </select>
              <select data-pending-staff="${esc(u.user_id)}"${(currentSubRole === "assistant" || currentSubRole === "supervisor") ? " disabled" : ""}>
                ${buildStaffOptionsHtml(roster, guessedStaff)}
              </select>
              <button type="button" class="ac-btn primary" data-approve-uid="${esc(u.user_id)}">✓ 核准開通</button>
              <button type="button" class="ac-btn danger" data-reject-uid="${esc(u.user_id)}">✕ 拒絕</button>
            </div>
          </div>
        `;
      }).join("");
    }

    if (preListEl) {
      const preRows = preRes.data || [];
      preListEl.innerHTML = preRows.map(p => {
        const roleLabel = p.sub_role === "admin"
          ? "管理員"
          : (p.sub_role === "assistant" ? "助理" : (p.sub_role === "supervisor" ? "上級長官（唯讀）" : "檢驗員"));
        const staffLabel = p.sub_role === "assistant"
          ? "助理專用"
          : (p.sub_role === "supervisor" ? "全站唯讀" : (p.staff_name || "未指定同仁"));
        return `
          <div class="ac-user-row">
            <div>
              <strong>${esc(p.email)}</strong><span class="ac-provider-tag ms">待首次登入</span>
              <div style="font-size:10px;color:#6d7b86">${esc(roleLabel)} · ${esc(staffLabel)}</div>
            </div>
            <button type="button" class="ac-btn danger" data-del-pre-email="${esc(p.email)}">移除</button>
          </div>
        `;
      }).join("");
    }

    listEl.innerHTML = activeUsers.map(u => {
      const currentSubRole = u.sub_role || u.role || "inspector";
      const lowerEmail = String(u.email || "").toLowerCase();
      const isBuiltInAdmin = ADMIN_EMAILS.includes(lowerEmail);
      const isBuiltInGuest = lowerEmail === GUEST_EMAIL;
      const isSelf = u.user_id === cloudState.user?.id;
      const providerTag = u.auth_provider === "azure"
        ? '<span class="ac-provider-tag ms">Microsoft</span>'
        : '<span class="ac-provider-tag pw">密碼</span>';
      const chgPwTag = (u.auth_provider !== "azure" && u.must_change_password)
        ? '<span class="ac-provider-tag" style="background:#fef3c7;color:#92400e">待改密碼</span>'
        : "";
      const titleText = u.display_name ? `${u.display_name}（${formatUserDisplay(u.email)}）` : formatUserDisplay(u.email);
      const resetPwBtn = (!isBuiltInAdmin && !isSelf && u.auth_provider !== "azure")
        ? `<button type="button" class="ac-btn" data-reset-pw-uid="${esc(u.user_id)}" data-reset-pw-label="${esc(formatUserDisplay(u.email))}" title="將此帳號密碼重設為預設 123456">🔑 重設密碼</button>`
        : "";
      const revokeBtn = (!isBuiltInAdmin && !isBuiltInGuest && !isSelf)
        ? `<button type="button" class="ac-btn warn" data-revoke-uid="${esc(u.user_id)}">停用</button>`
        : "";
      return `
        <div class="ac-user-row">
          <div>
            <strong>${esc(titleText)}</strong>${providerTag}${chgPwTag}
            <div style="font-size:10px;color:#6d7b86">${esc(u.email)}</div>
          </div>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
            <select data-user-role="${esc(u.user_id)}"${isBuiltInAdmin ? " disabled" : ""}>
              <option value="inspector"${currentSubRole === "inspector" ? " selected" : ""}>檢驗員</option>
              <option value="assistant"${currentSubRole === "assistant" ? " selected" : ""}>助理（僅上傳工作）</option>
              <option value="supervisor"${currentSubRole === "supervisor" ? " selected" : ""}>上級長官（全站唯讀）</option>
              <option value="admin"${currentSubRole === "admin" ? " selected" : ""}>管理員</option>
            </select>
            <select data-user-staff="${esc(u.user_id)}"${(currentSubRole === "assistant" || currentSubRole === "supervisor") ? " disabled" : ""}>
              ${buildStaffOptionsHtml(roster, u.staff_id, "-- 未綁定姓名 --", archivedRoster, u.staff_name || "")}
            </select>
            ${resetPwBtn}${revokeBtn}
          </div>
        </div>
      `;
    }).join("");
  }

  async function adminApproveUser(userId, nextSubRole = "inspector", nextStaffId = "") {
    if (!isAdmin() || !cloudState.supabase || !userId) return { error: { message: "權限不足" } };
    const fields = buildRoleAssignmentFields(nextSubRole, nextStaffId, "助理專用");
    const nowIso = new Date().toISOString();
    const { error } = await cloudState.supabase
      .from("user_profiles")
      .update({
        ...fields,
        approved: true,
        approved_at: nowIso,
        approved_by: cloudState.user?.id || null,
        updated_at: nowIso
      })
      .eq("user_id", userId);
    if (error) {
      setAdminMsg(`核准開通失敗：${error.message}`, true);
      return { error };
    }
    setAdminMsg("✓ 已核准開通帳號，同仁重新檢查或重整頁面即可進入系統。");
    await refreshAdminUsersList();
    return { error: null };
  }

  async function adminRevokeUser(userId) {
    if (!isAdmin() || !cloudState.supabase || !userId) return { error: { message: "權限不足" } };
    if (userId === cloudState.user?.id) {
      setAdminMsg("無法停用目前登入中的本人帳號。", true);
      return { error: { message: "無法停用本人帳號" } };
    }
    const { error } = await cloudState.supabase
      .from("user_profiles")
      .update({ approved: false, updated_at: new Date().toISOString() })
      .eq("user_id", userId);
    if (error) {
      setAdminMsg(`停用帳號失敗：${error.message}`, true);
      return { error };
    }
    setAdminMsg("✓ 已停用該帳號權限（將被阻擋於登入閘門外）。");
    await refreshAdminUsersList();
    return { error: null };
  }

  async function adminDeleteUserProfile(userId) {
    if (!isAdmin() || !cloudState.supabase || !userId) return { error: { message: "權限不足" } };
    if (userId === cloudState.user?.id) {
      setAdminMsg("無法刪除目前登入中的本人帳號。", true);
      return { error: { message: "無法刪除本人帳號" } };
    }
    const { error } = await cloudState.supabase
      .from("user_profiles")
      .delete()
      .eq("user_id", userId);
    if (error) {
      setAdminMsg(`移除申請失敗：${error.message}`, true);
      return { error };
    }
    setAdminMsg("✓ 已拒絕並移除該筆申請紀錄。");
    await refreshAdminUsersList();
    return { error: null };
  }

  async function adminPreapproveEmail(rawEmail, targetSubRole = "inspector", staffId = "") {
    if (!isAdmin() || !cloudState.supabase) return { error: { message: "權限不足" } };
    const email = String(rawEmail || "").trim().toLowerCase();
    if (!email || !email.includes("@")) {
      setAdminMsg("請輸入完整的公司 Microsoft Email（需含 @）。", true);
      return { error: { message: "Email 格式不正確" } };
    }
    const { data: existingPending } = await cloudState.supabase
      .from("user_profiles")
      .select("user_id,approved")
      .ilike("email", email)
      .maybeSingle();
    if (existingPending?.user_id && !existingPending.approved) {
      return await adminApproveUser(existingPending.user_id, targetSubRole, staffId);
    }
    const fields = buildRoleAssignmentFields(targetSubRole, staffId, "助理專用");
    const { error } = await cloudState.supabase
      .from("preapproved_users")
      .upsert({
        email,
        ...fields,
        created_by: cloudState.user?.id || null,
        created_at: new Date().toISOString(),
        claimed_at: null,
        claimed_by: null
      }, { onConflict: "email" });
    if (error) {
      setAdminMsg(`加入預先開通白名單失敗：${error.message}`, true);
      return { error };
    }
    setAdminMsg(`✓ 已將「${email}」加入 Microsoft 預先開通白名單，該同仁首次以 Microsoft 登入即可直接進入。`);
    await refreshAdminUsersList();
    return { error: null };
  }

  async function adminDeletePreapprovedEmail(email) {
    if (!isAdmin() || !cloudState.supabase || !email) return { error: { message: "權限不足" } };
    const { error } = await cloudState.supabase
      .from("preapproved_users")
      .delete()
      .eq("email", String(email).trim().toLowerCase());
    if (error) {
      setAdminMsg(`移除白名單失敗：${error.message}`, true);
      return { error };
    }
    setAdminMsg(`✓ 已從預先開通白名單移除「${email}」。`);
    await refreshAdminUsersList();
    return { error: null };
  }

  async function adminResetUserPassword(userId) {
    if (!isAdmin() || !cloudState.supabase || !userId) return { error: { message: "權限不足" } };
    if (userId === cloudState.user?.id) {
      setAdminMsg("無法於此重設本人密碼。", true);
      return { error: { message: "無法重設本人密碼" } };
    }
    const { error } = await cloudState.supabase.rpc("admin_reset_user_password", { p_target_user_id: userId });
    if (error) {
      setAdminMsg(`重設密碼失敗：${error.message}`, true);
      return { error };
    }
    setAdminMsg("✓ 已將該帳號密碼重設為預設 123456，對方下次登入必須立即變更密碼。");
    await refreshAdminUsersList();
    return { error: null };
  }

  async function adminCreateUser(rawAccount, passwordOrRole, targetRoleOrStaff, maybeStaffId) {
    if (!isAdmin()) return { error: { message: "僅限管理員建立帳號。" } };
    const cfg = window.APP_SUPABASE_CONFIG;
    if (!cfg?.url || !cfg?.publishableKey || !window.supabase?.createClient) {
      return { error: { message: "Supabase 尚未初始化。" } };
    }
    const hasRoleAsSecond = ["inspector", "assistant", "admin"].includes(passwordOrRole);
    const targetRole = hasRoleAsSecond ? passwordOrRole : (targetRoleOrStaff || "inspector");
    const staffId = hasRoleAsSecond ? (targetRoleOrStaff || "") : (maybeStaffId || "");
    const email = normalizeAuthEmail(rawAccount);
    if (!email) return { error: { message: "請輸入帳號或 Email。" } };

    setAdminMsg("正在建立系統帳號（預設密碼 123456）…");
    const tempClient = window.supabase.createClient(cfg.url, cfg.publishableKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
        storageKey: "ac-admin-signup-tmp"
      }
    });
    const res = await tempClient.auth.signUp({ email, password: DEFAULT_INIT_PASSWORD });
    if (res.error) {
      setAdminMsg(`建立帳號失敗：${res.error.message}`, true);
      return { error: res.error };
    }
    if (res.data?.user && Array.isArray(res.data.user.identities) && res.data.user.identities.length === 0) {
      setAdminMsg("此帳號或 Email 已經註冊存在。", true);
      return { error: { message: "此帳號或 Email 已經註冊存在。" } };
    }
    const newUid = res.data?.user?.id;
    if (!newUid) {
      setAdminMsg("建立帳號未取得使用者 ID。", true);
      return { error: { message: "未取得使用者 ID" } };
    }

    const fields = buildRoleAssignmentFields(targetRole, staffId, `助理(${formatUserDisplay(email)})`);
    const nowIso = new Date().toISOString();
    const profRow = {
      user_id: newUid,
      email,
      ...fields,
      approved: true,
      must_change_password: true,
      approved_at: nowIso,
      approved_by: cloudState.user?.id || null,
      auth_provider: "email",
      updated_at: nowIso
    };
    const { error: profErr } = await cloudState.supabase
      .from("user_profiles")
      .upsert(profRow, { onConflict: "user_id" });
    if (profErr) {
      setAdminMsg(`帳號已建立，但寫入角色權限失敗：${profErr.message}`, true);
      return { error: profErr };
    }
    setAdminMsg(`✓ 已建立帳號「${formatUserDisplay(email)}」（初始密碼 123456，對方首次登入須立即變更密碼）。`);
    await refreshAdminUsersList();
    return { error: null, user: res.data.user };
  }

  async function adminUpdateUserRole(userId, nextSubRole, nextStaffId) {
    if (!isAdmin() || !cloudState.supabase || !userId) return { error: { message: "權限不足" } };
    const fields = buildRoleAssignmentFields(nextSubRole, nextStaffId, "助理專用");
    const { error } = await cloudState.supabase
      .from("user_profiles")
      .update({
        ...fields,
        updated_at: new Date().toISOString()
      })
      .eq("user_id", userId);
    if (error) {
      setAdminMsg(`更新權限失敗：${error.message}`, true);
      return { error };
    }
    setAdminMsg("✓ 已更新帳號角色與對應姓名。");
    await refreshAdminUsersList();
    return { error: null };
  }

  function openModal() {
    const modal = document.getElementById("history-modal");
    if (!modal) return;
    modal.hidden = false;
    updateHeaderAndModalUI();
    if (isLoggedIn()) {
      refreshCloudHistory();
      if (isAdmin()) refreshAdminUsersList();
    }
  }

  function closeModal() {
    const modal = document.getElementById("history-modal");
    if (modal) modal.hidden = true;
  }

  async function performPasswordLogin(emailInputId, passwordInputId, btnId) {
    if (!cloudState.supabase) { setAuthMsg("Supabase 尚未初始化", true); return; }
    const rawAccount = (document.getElementById(emailInputId)?.value || "").trim();
    const password = document.getElementById(passwordInputId)?.value || "";
    const email = normalizeAuthEmail(rawAccount);
    if (!email || !password) { setAuthMsg("請輸入帳號（或 Email）與密碼。", true); return; }

    const btn = document.getElementById(btnId);
    if (btn) btn.disabled = true;
    setAuthMsg("正在驗證登入…");

    const res = await cloudState.supabase.auth.signInWithPassword({ email, password });
    if (btn) btn.disabled = false;
    if (res.error) { setAuthMsg(`登入失敗：${res.error.message}`, true); return; }

    cloudState.user = res.data.user;
    if (document.getElementById(passwordInputId)) document.getElementById(passwordInputId).value = "";
    await onSessionEstablished({ isFreshLogin: true });
  }

  async function handleMicrosoftLogin() {
    if (!cloudState.supabase) { setAuthMsg("Supabase 尚未初始化", true); return; }
    setAuthMsg("正在前往公司 Microsoft 登入畫面…");
    try { localStorage.setItem("dispatch-post-login-redirect", "1"); } catch (_) {}
    const hostOrigin = (window.location.hostname === "0.0.0.0" || window.location.hostname === "127.0.0.1")
      ? `${window.location.protocol}//localhost${window.location.port ? ":" + window.location.port : ""}`
      : window.location.origin;
    const baseDir = String(window.location.pathname || "/").replace(/[^/]*$/, "");
    const redirectTo = `${hostOrigin}${baseDir || "/"}attendance.html`;
    const { error } = await cloudState.supabase.auth.signInWithOAuth({
      provider: "azure",
      options: {
        redirectTo,
        scopes: "email profile openid",
        queryParams: { prompt: "select_account" }
      }
    });
    if (error) {
      try { localStorage.removeItem("dispatch-post-login-redirect"); } catch (_) {}
      setAuthMsg(`Microsoft 登入失敗：${error.message}`, true);
    }
  }

  async function handleLogout() {
    if (!cloudState.supabase) return;
    try { localStorage.removeItem("dispatch-post-login-redirect"); } catch (_) {}
    const { error } = await cloudState.supabase.auth.signOut();
    if (error) { setAuthMsg(`登出失敗：${error.message}`, true); return; }
    cloudState.user = null;
    cloudState.profile = null;
    cloudState.pendingUsersCount = 0;
    cloudState.historyRows = [];
    closeModal();
    updateHeaderAndModalUI();
    renderModalHistoryList([]);
    setAuthMsg("已登出系統，請重新登入。");
    notifyListeners("logout");
  }

  async function recheckApprovalStatus() {
    if (!cloudState.supabase || !cloudState.user) return;
    const btn = document.getElementById("ac-gate-recheck-btn");
    if (btn) btn.disabled = true;
    setAuthMsg("正在檢查管理員開通狀態…");
    await onSessionEstablished({ isFreshLogin: true });
    if (btn) btn.disabled = false;
    if (isPendingApproval()) {
      setAuthMsg("目前仍為待審核狀態，請確認管理員已於「帳號管理」點擊核准開通。", true);
    }
  }

  async function completeFirstLoginPasswordChange(newPassword, confirmPassword) {
    if (!cloudState.supabase || !cloudState.user) return { error: { message: "尚未登入" } };
    const pw = String(newPassword || "");
    const confirmPw = String(confirmPassword || "");
    if (pw.length < 6) {
      setAuthMsg("新密碼長度至少需要 6 個字元。", true);
      return { error: { message: "密碼長度不足 6 碼" } };
    }
    if (pw === DEFAULT_INIT_PASSWORD) {
      setAuthMsg("不可繼續使用預設密碼 123456，請設定其他個人密碼。", true);
      return { error: { message: "不可使用預設密碼 123456" } };
    }
    if (pw !== confirmPw) {
      setAuthMsg("兩次輸入的新密碼不一致。", true);
      return { error: { message: "密碼確認不一致" } };
    }
    const btn = document.getElementById("ac-gate-chgpw-btn");
    if (btn) btn.disabled = true;
    setAuthMsg("正在更新個人密碼…");

    const { error: updErr } = await cloudState.supabase.auth.updateUser({ password: pw });
    if (updErr) {
      if (btn) btn.disabled = false;
      setAuthMsg(`更新密碼失敗：${updErr.message}`, true);
      return { error: updErr };
    }
    const { data: rpcRow, error: rpcErr } = await cloudState.supabase.rpc("complete_password_change");
    if (btn) btn.disabled = false;
    if (rpcErr) {
      setAuthMsg(`寫入變更狀態失敗：${rpcErr.message}`, true);
      return { error: rpcErr };
    }
    const row = Array.isArray(rpcRow) ? rpcRow[0] : rpcRow;
    cloudState.profile = row || { ...cloudState.profile, must_change_password: false };
    for (const id of ["ac-new-pw", "ac-new-pw-confirm"]) {
      const inp = document.getElementById(id);
      if (inp) inp.value = "";
    }
    await onSessionEstablished({ isFreshLogin: true });
    return { error: null };
  }

  function getRoleLandingFile() {
    return isAssistant() ? "upload.html" : "attendance.html";
  }

  function redirectToRoleHomeIfNeeded({ isFreshLogin = false } = {}) {
    const targetFile = getRoleLandingFile();
    const curPath = String(location.pathname || "");
    const baseDir = curPath.replace(/[^/]*$/, "");
    if (isAssistant()) {
      const forbiddenForAssistant = ["index.html", "coordinates.html", "tools.html"].some(
        fn => curPath === fn || curPath.endsWith("/" + fn)
      );
      if (forbiddenForAssistant) {
        location.href = `${baseDir || "/"}${targetFile}`;
        return true;
      }
    }
    const isBareRoot = curPath === "" || curPath.endsWith("/");
    const alreadyOnTarget = curPath === targetFile || curPath.endsWith("/" + targetFile);
    if (!isFreshLogin && !isBareRoot) return false;
    if (isBareRoot && !isFreshLogin && !isAssistant() && document.getElementById("cal-days")) {
      return false;
    }
    if (alreadyOnTarget) return false;
    location.href = `${baseDir || "/"}${targetFile}`;
    return true;
  }

  async function onSessionEstablished(options = {}) {
    const { isFreshLogin = false } = options;
    await syncUserProfile();
    if (!isApproved()) {
      cloudState.historyRows = [];
      cloudState.pendingUsersCount = 0;
      closeModal();
      updateHeaderAndModalUI();
      renderModalHistoryList([]);
      notifyListeners("pending_approval");
      return false;
    }
    if (needsPasswordChange()) {
      cloudState.historyRows = [];
      cloudState.pendingUsersCount = 0;
      closeModal();
      updateHeaderAndModalUI();
      renderModalHistoryList([]);
      setAuthMsg("請立即設定專屬個人新密碼（不可為 123456）。");
      notifyListeners("must_change_password");
      return false;
    }
    try { localStorage.removeItem("dispatch-post-login-redirect"); } catch (_) {}
    await pullTeamState();
    if (isAdmin()) await refreshAdminUsersList();
    updateHeaderAndModalUI();
    await refreshCloudHistory();
    notifyListeners("login");
    redirectToRoleHomeIfNeeded({ isFreshLogin });
    return true;
  }

  function extractOAuthCallbackError() {
    const queryParams = new URLSearchParams(location.search || "");
    const hashRaw = String(location.hash || "").replace(/^#/, "");
    const hashParams = new URLSearchParams(hashRaw.includes("=") ? hashRaw : "");
    const err = queryParams.get("error") || hashParams.get("error");
    const desc = queryParams.get("error_description") || hashParams.get("error_description") || "";
    if (!err && !desc) return "";
    const decoded = String(desc || err).replace(/\+/g, " ");
    if (/provider is not enabled|azure/i.test(decoded) && /enabled/i.test(decoded)) {
      return "Microsoft (Azure) 登入尚未於 Supabase 後台啟用，請管理員依 SUPABASE_SETUP.md 完成 Azure Provider 設定。";
    }
    if (/email/i.test(decoded)) {
      return `Microsoft 登入未取得有效的公司 Email：${decoded}`;
    }
    return `Microsoft 登入失敗：${decoded}`;
  }

  async function initCloud() {
    const cfg = window.APP_SUPABASE_CONFIG;
    if (!cfg?.url || !cfg?.publishableKey || !window.supabase?.createClient) {
      cloudState.ready = true;
      setAuthMsg("雲端 SDK 或設定檔未載入，無法進行認證。", true);
      updateHeaderAndModalUI();
      notifyListeners("init_offline");
      return;
    }

    const oauthErrMsg = extractOAuthCallbackError();
    if (oauthErrMsg) {
      try { history.replaceState(null, "", location.pathname); } catch (_) {}
    }

    cloudState.supabase = window.supabase.createClient(cfg.url, cfg.publishableKey);
    const { data, error } = await cloudState.supabase.auth.getSession();
    if (error) {
      cloudState.ready = true;
      setAuthMsg(`Supabase 初始化失敗：${error.message}`, true);
      updateHeaderAndModalUI();
      notifyListeners("init_error");
      return;
    }

    cloudState.user = data.session?.user || null;
    const isOAuthCallback = location.hash.includes("access_token=") || location.search.includes("code=");
    let pendingPostLogin = false;
    try { pendingPostLogin = localStorage.getItem("dispatch-post-login-redirect") === "1"; } catch (_) {}
    if (cloudState.user && isOAuthCallback) {
      try { history.replaceState(null, "", location.pathname); } catch (_) {}
    }

    if (cloudState.user) {
      await onSessionEstablished({ isFreshLogin: isOAuthCallback || pendingPostLogin });
    } else {
      renderModalHistoryList([]);
      if (oauthErrMsg) {
        setAuthMsg(oauthErrMsg, true);
      } else {
        setAuthMsg("請使用公司 Microsoft 帳號或系統帳號登入。");
      }
    }

    cloudState.ready = true;
    updateHeaderAndModalUI();
    notifyListeners("init_done");

    cloudState.supabase.auth.onAuthStateChange(async (event, session) => {
      const prevId = cloudState.user?.id || null;
      const nextUser = session?.user || null;
      cloudState.user = nextUser;
      if (event === "SIGNED_IN" && nextUser && (nextUser.id !== prevId || !cloudState.profile)) {
        const isOAuthCb = location.hash.includes("access_token=") || location.search.includes("code=");
        let pendingLogin = false;
        try { pendingLogin = localStorage.getItem("dispatch-post-login-redirect") === "1"; } catch (_) {}
        if (isOAuthCb) {
          try { history.replaceState(null, "", location.pathname); } catch (_) {}
        }
        await onSessionEstablished({ isFreshLogin: isOAuthCb || pendingLogin });
      } else if (event === "SIGNED_OUT") {
        cloudState.profile = null;
        cloudState.pendingUsersCount = 0;
        cloudState.historyRows = [];
        closeModal();
        updateHeaderAndModalUI();
        renderModalHistoryList([]);
        setAuthMsg("已登出系統，請重新登入。");
        notifyListeners("logout");
      }
    });
  }

  function wireSharedEvents() {
    document.addEventListener("submit", e => {
      if (e.target.id === "ac-gate-form") {
        e.preventDefault();
        performPasswordLogin("ac-gate-email", "ac-gate-password", "ac-gate-login-btn");
      } else if (e.target.id === "ac-gate-chgpw-form") {
        e.preventDefault();
        const pw = document.getElementById("ac-new-pw")?.value || "";
        const confirmPw = document.getElementById("ac-new-pw-confirm")?.value || "";
        completeFirstLoginPasswordChange(pw, confirmPw);
      }
    });

    document.addEventListener("click", async e => {
      if (e.target.closest("#nav-history-btn") || e.target.closest("#quick-history-btn")) {
        e.preventDefault();
        openModal();
        return;
      }
      if (e.target.closest("#ac-modal-close") || e.target.id === "history-modal") {
        closeModal();
        return;
      }
      if (e.target.closest("#ac-ms-login") || e.target.closest("#ac-gate-ms-login")) {
        handleMicrosoftLogin();
        return;
      }
      if (e.target.closest("#ac-gate-recheck-btn")) {
        recheckApprovalStatus();
        return;
      }
      if (e.target.closest("#ac-gate-switch-btn") || e.target.closest("#ac-gate-chgpw-logout-btn")) {
        handleLogout();
        return;
      }
      if (e.target.closest("#ac-login")) {
        performPasswordLogin("ac-email", "ac-password", "ac-login");
        return;
      }
      if (e.target.closest("#ac-pre-btn")) {
        const preEmail = document.getElementById("ac-pre-email")?.value || "";
        const preRole = document.getElementById("ac-pre-role")?.value || "inspector";
        const preStaff = document.getElementById("ac-pre-staff")?.value || "";
        const btn = document.getElementById("ac-pre-btn");
        if (btn) btn.disabled = true;
        const { error } = await adminPreapproveEmail(preEmail, preRole, preStaff);
        if (btn) btn.disabled = false;
        if (!error && document.getElementById("ac-pre-email")) {
          document.getElementById("ac-pre-email").value = "";
        }
        return;
      }
      if (e.target.closest("#ac-reg-btn")) {
        const regEmail = document.getElementById("ac-reg-email")?.value || "";
        const regRole = document.getElementById("ac-reg-role")?.value || "inspector";
        const regStaff = document.getElementById("ac-reg-staff")?.value || "";
        const btn = document.getElementById("ac-reg-btn");
        if (btn) btn.disabled = true;
        const { error } = await adminCreateUser(regEmail, regRole, regStaff);
        if (btn) btn.disabled = false;
        if (!error && document.getElementById("ac-reg-email")) {
          document.getElementById("ac-reg-email").value = "";
        }
        return;
      }
      const resetPwBtn = e.target.closest("button[data-reset-pw-uid]");
      if (resetPwBtn) {
        const label = resetPwBtn.dataset.resetPwLabel || "此帳號";
        if (typeof window.confirm === "function" && !window.confirm(`確定要將「${label}」的密碼重設為預設 123456，並要求對方下次登入立即更改密碼嗎？`)) {
          return;
        }
        resetPwBtn.disabled = true;
        await adminResetUserPassword(resetPwBtn.dataset.resetPwUid);
        resetPwBtn.disabled = false;
        return;
      }
      const approveBtn = e.target.closest("button[data-approve-uid]");
      if (approveBtn) {
        const uid = approveBtn.dataset.approveUid;
        const rowEl = approveBtn.closest(".ac-user-row");
        const nextRole = rowEl?.querySelector(`select[data-pending-role="${uid}"]`)?.value || "inspector";
        const nextStaff = rowEl?.querySelector(`select[data-pending-staff="${uid}"]`)?.value || "";
        approveBtn.disabled = true;
        await adminApproveUser(uid, nextRole, nextStaff);
        approveBtn.disabled = false;
        return;
      }
      const rejectBtn = e.target.closest("button[data-reject-uid]");
      if (rejectBtn) {
        rejectBtn.disabled = true;
        await adminDeleteUserProfile(rejectBtn.dataset.rejectUid);
        rejectBtn.disabled = false;
        return;
      }
      const revokeBtn = e.target.closest("button[data-revoke-uid]");
      if (revokeBtn) {
        revokeBtn.disabled = true;
        await adminRevokeUser(revokeBtn.dataset.revokeUid);
        revokeBtn.disabled = false;
        return;
      }
      const delPreBtn = e.target.closest("button[data-del-pre-email]");
      if (delPreBtn) {
        delPreBtn.disabled = true;
        await adminDeletePreapprovedEmail(delPreBtn.dataset.delPreEmail);
        delPreBtn.disabled = false;
        return;
      }
      if (e.target.closest("#ac-logout")) {
        handleLogout();
        return;
      }
      if (e.target.closest("#ac-refresh")) {
        pullTeamState().then(() => refreshCloudHistory());
        return;
      }
      const loadBtn = e.target.closest("button[data-ac-load-date]");
      if (loadBtn) {
        loadCloudDispatch(loadBtn.dataset.acLoadDate, { redirect: true });
      }
    });

    document.addEventListener("change", e => {
      if (e.target.id === "ac-bind-staff") {
        bindMyStaff(e.target.value);
        return;
      }
      if (e.target.id === "ac-reg-role" || e.target.id === "ac-pre-role") {
        const targetId = e.target.id === "ac-reg-role" ? "ac-reg-staff" : "ac-pre-staff";
        const staffSel = document.getElementById(targetId);
        if (staffSel) {
          const noBind = e.target.value === "assistant" || e.target.value === "supervisor";
          staffSel.disabled = noBind;
          if (noBind) staffSel.value = "";
        }
        return;
      }
      const pendingRoleSel = e.target.closest("select[data-pending-role]");
      if (pendingRoleSel) {
        const uid = pendingRoleSel.dataset.pendingRole;
        const staffSel = pendingRoleSel.closest(".ac-user-row")?.querySelector(`select[data-pending-staff="${uid}"]`);
        if (staffSel) {
          const noBind = pendingRoleSel.value === "assistant" || pendingRoleSel.value === "supervisor";
          staffSel.disabled = noBind;
          if (noBind) staffSel.value = "";
        }
        return;
      }
      const roleSel = e.target.closest("select[data-user-role]");
      const staffSel = e.target.closest("select[data-user-staff]");
      if (roleSel || staffSel) {
        const uid = (roleSel || staffSel).dataset.userRole || (roleSel || staffSel).dataset.userStaff;
        const rowEl = (roleSel || staffSel).closest(".ac-user-row");
        const nextRole = rowEl?.querySelector(`select[data-user-role="${uid}"]`)?.value || "inspector";
        const nextStaff = rowEl?.querySelector(`select[data-user-staff="${uid}"]`)?.value || "";
        adminUpdateUserRole(uid, nextRole, nextStaff);
      }
    });

    window.addEventListener("keydown", e => {
      const modal = document.getElementById("history-modal");
      if (e.key === "Escape" && modal && !modal.hidden) closeModal();
    });
  }

  // 對外暴露全站統一 API
  window.AppCloud = {
    ADMIN_EMAIL,
    STANDARD_ZONE_DEFS,
    initReady: null,
    isLoggedIn,
    isApproved,
    isPendingApproval,
    needsPasswordChange,
    isAdmin,
    isAssistant,
    isSupervisor,
    isInspector,
    isRestrictedInspector,
    canUploadWork,
    canEditDailyNotes,
    canManageCoordPresets,
    canAccessTools,
    getMyStaffId,
    getMyStaffName,
    bindMyStaff,
    recheckApprovalStatus,
    adminCreateUser,
    adminUpdateUserRole,
    adminApproveUser,
    adminRevokeUser,
    adminDeleteUserProfile,
    adminResetUserPassword,
    adminPreapproveEmail,
    adminDeletePreapprovedEmail,
    getSnapshot,
    getArchivedRoster() {
      return loadJson("dispatch-roster-v2", { archivedRoster: [] }).archivedRoster || [];
    },
    openModal,
    closeModal,
    pullTeamState,
    pushTeamStateRoster,
    pushTeamStateDayNotes,
    pushDailyAttendance,
    refreshCloudHistory,
    loadCloudDispatch,
    saveTeamDispatchHistory,
    savePreUploadedWork,
    deleteCloudDispatch,
    getDispatchAssignmentStats,
    isFullyAssigned,
    hasAssignedStaff,
    cleanWorkSummary,
    disambiguateJobsByForeman,
    decodeGridCode,
    extractAndDecodeGridCodes,
    mergePreCreatedWithRaw,
    upsertPreCreatedJob,
    deletePreCreatedTeam,
    deleteCloudWorkItem,
    alignPreCreatedTeam,
    buildJobSignature,
    buildJobLooseSignature,
    saveWorkNoteRow,
    fetchCoordPresets,
    upsertCoordPreset,
    deleteCoordPreset,
    fetchAnnouncements,
    upsertAnnouncement,
    deleteAnnouncement,
    fetchOvertimeRotation,
    saveOvertimeRotation,
    getSupportStaff,
    fetchSupportStaff,
    addSupportStaff,
    removeSupportStaff,
    addAcceptanceRow,
    deleteAcceptanceRow,
    fetchAcceptanceRecords,
    onChange(cb) {
      cloudState.listeners.add(cb);
      return () => cloudState.listeners.delete(cb);
    }
  };

  function boot() {
    injectSharedStylesAndModal();
    wireSharedEvents();
    updateHeaderAndModalUI();
    const shouldOpenModal = location.hash === "#history";
    window.AppCloud.initReady = initCloud().then(() => {
      if (shouldOpenModal) openModal();
      return getSnapshot();
    });
  }

  if (document.body) {
    boot();
  } else {
    document.addEventListener("DOMContentLoaded", boot);
  }
})();
