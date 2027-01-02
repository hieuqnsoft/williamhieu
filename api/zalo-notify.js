/**
 * Vercel Serverless Function & Daily Cron Endpoint: Zalo Bot Match Schedule Notifier
 *
 * Official Zalo Bot API (https://docs.zaloplatforms.com/docs/BOT/apis/sendPhoto & sendMessage):
 *   POST https://bot-api.zaloplatforms.com/bot<BOT_TOKEN>/sendPhoto (multipart/form-data PNG image)
 *   POST https://bot-api.zaloplatforms.com/bot<BOT_TOKEN>/sendMessage (text fallback)
 *   (Also supports Zalo OA v3 API https://openapi.zalo.me/v3.0/oa/message/cs when apiMode === "oa")
 *
 * Automated Schedule (.github/workflows/zalo-daily-notify.yml):
 *   "45 22 * * *" UTC === 05:45 AM Asia/Ho_Chi_Minh (UTC+7) every day (skips if 0 matches).
 *
 * Environment Variables (set in Vercel Project Settings -> Environment Variables):
 *   ZALO_BOT_TOKEN   - Bot token from Zalo Bot Creator (or OA access token if ZALO_API_MODE=oa)
 *   ZALO_CHAT_ID     - Recipient chat_id / group chat_id (comma-separated for multiple chats)
 *   ZALO_TARGET_DAY  - "auto" (default: yesterday evening + today results & upcoming schedule)
 *                      | "today" | "tomorrow" | "both"
 *   ZALO_SEND_MODE   - "image" (default: PNG card via sendPhoto) | "text" (compact markdown via sendMessage)
 *   ZALO_API_MODE    - "bot" (default, bot-api.zaloplatforms.com) | "oa" (openapi.zalo.me v3)
 *   ZALO_SKIP_EMPTY  - "1" (default: skip cron send if 0 matches) | "0" (force send even if empty)
 *   CRON_SECRET      - Optional bearer secret
 */
import { renderDigestPng } from "./_lib/zalo-card.js";

const NOTIFY_LEAGUES = [
  { key: "ENG-Premier League", name: "Ngoại Hạng Anh", espn: "eng.1", priority: 1, fullLeague: true },
  { key: "INT-Champions League", name: "Cúp C1 Châu Âu", espn: "uefa.champions", priority: 2, fullLeague: false },
  { key: "ESP-La Liga", name: "La Liga", espn: "esp.1", priority: 3, fullLeague: false },
  { key: "ITA-Serie A", name: "Serie A", espn: "ita.1", priority: 4, fullLeague: false },
  { key: "ESP-Copa del Rey", name: "Cúp Nhà Vua TBN", espn: "esp.copa_del_rey", priority: 5, fullLeague: false },
  { key: "ESP-Supercopa", name: "Siêu Cúp TBN", espn: "esp.super_cup", priority: 6, fullLeague: false },
  { key: "ITA-Coppa Italia", name: "Coppa Italia", espn: "ita.coppa_italia", priority: 7, fullLeague: false },
  { key: "ITA-Supercoppa", name: "Siêu Cúp Ý", espn: "ita.super_cup", priority: 8, fullLeague: false },
  { key: "INT-Europa League", name: "Cúp C2 Châu Âu", espn: "uefa.europa", priority: 9, fullLeague: false },
  { key: "INT-Conference League", name: "Cúp C3 Châu Âu", espn: "uefa.europa.conf", priority: 10, fullLeague: false },
];

const TRACKED_CLUB_PATTERNS = [
  /\b(fc\s+)?barcelona\b/,                     // Barca
  /\breal\s+madrid\b/,                         // Real Madrid (excludes Real Sociedad/Betis/Villarreal)
  /\bcomo(\s+1907)?\b/,                        // Como
  /\b(ss\s+)?lazio\b/,                         // Lazio
  /\b(fc\s+)?internazionale(\s+milano)?\b/,    // Inter Milan (ESPN displayName)
  /\binter\s+milan\b/,                         // Inter Milan (alt)
  /^inter$/,                                   // Exact "Inter" (excludes Inter Miami)
  /\bac\s+milan\b/,                            // AC Milan
  /^milan$/,                                   // Exact "Milan"
];

function isTrackedClub(name) {
  const norm = String(name || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
  return TRACKED_CLUB_PATTERNS.some((re) => re.test(norm));
}

function shouldIncludeMatch(league, rawHome, rawAway) {
  if (league.fullLeague) return true;
  return isTrackedClub(rawHome) || isTrackedClub(rawAway);
}

const SHORT_NAMES = {
  "Manchester United": "Man Utd",
  "Manchester City": "Man City",
  "Tottenham Hotspur": "Tottenham",
  "Newcastle United": "Newcastle",
  "West Ham United": "West Ham",
  "Nottingham Forest": "Nottingham",
  "Wolverhampton Wanderers": "Wolves",
  "Brighton & Hove Albion": "Brighton",
  "Crystal Palace": "Crystal Palace",
  "AFC Bournemouth": "Bournemouth",
  "Leicester City": "Leicester",
  "Ipswich Town": "Ipswich",
  "Leeds United": "Leeds Utd",
  "Sheffield United": "Sheffield Utd",
  "Atletico Madrid": "Atlético",
  "Atlético Madrid": "Atlético",
  "Athletic Club": "Athletic",
  "Real Sociedad": "Sociedad",
  "Internazionale": "Inter Milan",
  "AC Milan": "AC Milan",
  "Barcelona": "Barca",
  "FC Barcelona": "Barca",
  "Como": "Como",
  "Como 1907": "Como",
  "Lazio": "Lazio",
  "Paris Saint-Germain": "PSG",
  "Bayern Munich": "Bayern",
  "Borussia Dortmund": "Dortmund",
  "Bayer Leverkusen": "Leverkusen",
};

function shortClub(name) {
  const s = String(name || "").trim();
  if (SHORT_NAMES[s]) return SHORT_NAMES[s];
  return s
    .replace(/^(FC|CF|AFC|RCD|UD|CD|SC|AS|SS|SSC|AC)\s+/i, "")
    .replace(/\s+(FC|CF|AFC|SAD|SC)$/i, "")
    .replace(/\s+United$/i, " Utd")
    .trim() || s;
}

const VN_OFFSET_MS = 7 * 3600 * 1000;

function getVietnamDateParts(date = new Date()) {
  const vn = new Date(date.getTime() + VN_OFFSET_MS);
  return {
    year: vn.getUTCFullYear(),
    month: vn.getUTCMonth() + 1,
    day: vn.getUTCDate(),
  };
}

function getVietnamDateStr(offsetDays = 0) {
  const p = getVietnamDateParts(new Date());
  const utc = new Date(Date.UTC(p.year, p.month - 1, p.day + offsetDays));
  const y = utc.getUTCFullYear();
  const m = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const d = String(utc.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function shiftYmd(dateStr, deltaDays) {
  const m = String(dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return String(dateStr || "").replace(/-/g, "");
  const utc = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + deltaDays));
  return `${utc.getUTCFullYear()}${String(utc.getUTCMonth() + 1).padStart(2, "0")}${String(utc.getUTCDate()).padStart(2, "0")}`;
}

function toVietnamDateKey(isoStr) {
  const ts = Date.parse(isoStr);
  if (!Number.isFinite(ts)) return String(isoStr || "").slice(0, 10);
  const p = getVietnamDateParts(new Date(ts));
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

function getVietnamHour(isoStr) {
  const ts = Date.parse(isoStr);
  if (!Number.isFinite(ts)) return -1;
  return new Date(ts + VN_OFFSET_MS).getUTCHours();
}

function formatVnTime(isoStr) {
  const ts = Date.parse(isoStr);
  if (!Number.isFinite(ts)) return "--:--";
  const vn = new Date(ts + VN_OFFSET_MS);
  return `${String(vn.getUTCHours()).padStart(2, "0")}:${String(vn.getUTCMinutes()).padStart(2, "0")}`;
}

const VN_WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

function formatVnDateHuman(dateStr) {
  const m = String(dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : dateStr;
}

function formatVnDayMonth(dateStr) {
  const m = String(dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}` : dateStr;
}

function formatVnShortDate(dateStr) {
  const m = String(dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dateStr;
  const utc = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return `${VN_WEEKDAYS[utc.getUTCDay()]}, ${m[3]}/${m[2]}`;
}

function americanToDecimalNum(val) {
  if (val === null || val === undefined || val === "") return null;
  const s = String(val).trim().toUpperCase();
  if (s === "EVEN" || s === "EV" || s === "PK") return 2.0;
  const n = Number(s.replace("+", ""));
  if (!Number.isFinite(n) || n === 0) return null;
  return n > 0 ? 1 + n / 100 : 1 + 100 / Math.abs(n);
}

function formatQuarterLine(val, signed = false) {
  const q = Math.round(val * 4) / 4;
  if (Math.abs(q) < 0.001) return "0";
  const sign = signed ? (q > 0 ? "+" : "-") : "";
  const abs = Math.abs(q);
  const whole = Math.floor(abs);
  const frac = Math.round((abs - whole) * 100);
  if (frac === 0) return `${sign}${whole}`;
  if (frac === 50) return `${sign}${whole}.5`;
  if (frac === 25) return `${sign}${whole}/${whole}.5`;
  if (frac === 75) return `${sign}${whole}.5/${whole + 1}`;
  return `${sign}${abs.toFixed(2)}`;
}

function poissonPmf(k, lam) {
  let p = Math.exp(-lam);
  for (let i = 1; i <= k; i++) p = (p * lam) / i;
  return p;
}

function buildQuickMatrix(lh, la) {
  const m = [];
  for (let h = 0; h <= 7; h++) {
    const ph = poissonPmf(h, lh);
    for (let a = 0; a <= 7; a++) {
      m.push({ h, a, p: ph * poissonPmf(a, la) });
    }
  }
  return m;
}

function calibrateLinesFromOdds(o) {
  const hDec = americanToDecimalNum(o.moneyline?.home?.close?.odds || o.moneyline?.home?.open?.odds || o.homeTeamOdds?.moneyLine);
  const dDec = americanToDecimalNum(o.moneyline?.draw?.close?.odds || o.moneyline?.draw?.open?.odds || o.drawOdds?.moneyLine);
  const aDec = americanToDecimalNum(o.moneyline?.away?.close?.odds || o.moneyline?.away?.open?.odds || o.awayTeamOdds?.moneyLine);
  const ovDec = americanToDecimalNum(o.total?.over?.close?.odds || o.total?.over?.open?.odds || o.overOdds);
  const unDec = americanToDecimalNum(o.total?.under?.close?.odds || o.total?.under?.open?.odds || o.underOdds);
  const rawOu = parseFloat(String(o.total?.over?.close?.line || o.total?.over?.open?.line || o.overUnder || "").replace(/^[ou]/i, ""));

  if (!hDec || !dDec || !aDec) return null;
  const invSum = 1 / hDec + 1 / dDec + 1 / aDec;
  const pH = 1 / hDec / invSum;
  const pA = 1 / aDec / invSum;

  let targetTotal = 2.65;
  if (Number.isFinite(rawOu) && ovDec && unDec) {
    const pOver = 1 / ovDec / (1 / ovDec + 1 / unDec);
    // Shift expected total goals based on over probability relative to 0.50
    targetTotal = Math.max(1.8, Math.min(4.2, rawOu + (pOver - 0.5) * 1.45));
  }

  let bestLh = targetTotal * 0.52;
  let bestLa = targetTotal * 0.48;
  let bestErr = Infinity;
  for (let diff = -2.2; diff <= 2.2; diff += 0.1) {
    const lh = Math.max(0.3, (targetTotal + diff) / 2);
    const la = Math.max(0.3, (targetTotal - diff) / 2);
    const mat = buildQuickMatrix(lh, la);
    let mH = 0;
    let mA = 0;
    for (const c of mat) {
      if (c.h > c.a) mH += c.p;
      else if (c.a > c.h) mA += c.p;
    }
    const err = Math.abs(mH - pH) + Math.abs(mA - pA);
    if (err < bestErr) {
      bestErr = err;
      bestLh = lh;
      bestLa = la;
    }
  }

  const mat = buildQuickMatrix(bestLh, bestLa);
  const ahCandidates = [-2.0, -1.75, -1.5, -1.25, -1.0, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0];
  let bestAh = 0;
  let bestAhDiff = Infinity;
  for (const line of ahCandidates) {
    const subs = Math.abs((line * 4) % 2) === 1 ? [line - 0.25, line + 0.25] : [line];
    let w = 0;
    let l = 0;
    for (const sl of subs) {
      for (const c of mat) {
        const net = c.h - c.a + sl;
        if (net > 0) w += c.p / subs.length;
        else if (net < 0) l += c.p / subs.length;
      }
    }
    const pWin = w + l > 0 ? w / (w + l) : 0.5;
    if (Math.abs(pWin - 0.5) < bestAhDiff) {
      bestAhDiff = Math.abs(pWin - 0.5);
      bestAh = line;
    }
  }

  const ouCandidates = [1.5, 2.0, 2.25, 2.5, 2.75, 3.0, 3.25, 3.5, 3.75, 4.0];
  let bestOu = 2.5;
  let bestOuDiff = Infinity;
  for (const line of ouCandidates) {
    const subs = Math.abs((line * 4) % 2) === 1 ? [line - 0.25, line + 0.25] : [line];
    let ov = 0;
    let un = 0;
    for (const sl of subs) {
      for (const c of mat) {
        const tot = c.h + c.a;
        if (tot > sl) ov += c.p / subs.length;
        else if (tot < sl) un += c.p / subs.length;
      }
    }
    const pOv = ov + un > 0 ? ov / (ov + un) : 0.5;
    if (Math.abs(pOv - 0.5) < bestOuDiff) {
      bestOuDiff = Math.abs(pOv - 0.5);
      bestOu = line;
    }
  }

  return {
    ahLabel: formatQuarterLine(bestAh, true),
    ouLabel: formatQuarterLine(bestOu, false),
  };
}

function parseOddsInfo(comp) {
  const o = Array.isArray(comp?.odds)
    ? comp.odds.find((x) => x && (x.moneyline || x.pointSpread || x.total || x.overUnder !== undefined || x.details))
    : null;
  if (!o) return { ahLabel: "", ouLabel: "", oddsText: "" };
  const cal = calibrateLinesFromOdds(o);
  if (cal) {
    return {
      ahLabel: cal.ahLabel,
      ouLabel: cal.ouLabel,
      oddsText: ` [Chấp ${cal.ahLabel} · T/X ${cal.ouLabel}]`,
    };
  }
  const parts = [];
  const rawSpread = String(o.pointSpread?.home?.close?.line || o.pointSpread?.home?.open?.line || o.details || "").trim();
  if (rawSpread) parts.push(`Chấp ${rawSpread}`);
  const rawOu = String(o.total?.over?.close?.line || o.total?.over?.open?.line || (o.overUnder !== undefined ? String(o.overUnder) : ""))
    .replace(/^[ou]/i, "")
    .trim();
  if (rawOu) parts.push(`T/X ${rawOu}`);
  return {
    ahLabel: rawSpread,
    ouLabel: rawOu,
    oddsText: parts.length > 0 ? ` [${parts.join(" · ")}]` : "",
  };
}

async function fetchEspnLeagueDay(league, yyyymmdd) {
  const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${league.espn}/scoreboard?dates=${yyyymmdd}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const resp = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!resp.ok) return [];
    const data = await resp.json();
    return (data.events || [])
      .map((ev) => {
        const comp = ev.competitions?.[0];
        const comps = comp?.competitors || [];
        const home = comps.find((c) => c.homeAway === "home") || comps[0];
        const away = comps.find((c) => c.homeAway === "away") || comps[1];
        if (!home || !away) return null;
        const rawHome = home.team?.displayName || home.team?.name || "";
        const rawAway = away.team?.displayName || away.team?.name || "";
        if (!shouldIncludeMatch(league, rawHome, rawAway)) return null;
        const dateIso = ev.date || comp?.date || "";
        const st = (comp?.status || ev.status || {})?.type || {};
        const isFinished = st.state === "post" || st.completed === true;
        const isLive = st.state === "in";
        const odds = parseOddsInfo(comp);
        return {
          id: String(ev.id),
          leagueKey: league.key,
          leagueName: league.name,
          leaguePriority: league.priority,
          dateIso,
          timestamp: new Date(dateIso).getTime(),
          home: shortClub(rawHome),
          away: shortClub(rawAway),
          homeLogo: home.team?.logo || "",
          awayLogo: away.team?.logo || "",
          homeScore: home.score,
          awayScore: away.score,
          isFinished,
          isLive,
          ahLabel: odds.ahLabel,
          ouLabel: odds.ouLabel,
          oddsText: odds.oddsText,
        };
      })
      .filter(Boolean);
  } catch (_) {
    clearTimeout(timer);
    return [];
  }
}

function sortMatches(list) {
  return [...list].sort((a, b) => a.leaguePriority - b.leaguePriority || a.timestamp - b.timestamp);
}

/**
 * Single deduplicated ESPN fetch across [yesterday, today, tomorrow] UTC windows.
 * Covers:
 *   - yesterdayStr 12:00-23:59 VN (tối hôm qua)
 *   - todayStr     00:00-23:59 VN (rạng sáng nay + cả ngày hôm nay)
 *   - tomorrowStr  00:00-23:59 VN (rạng sáng mai + ngày mai)
 */
async function fetchMatchesWindow(yesterdayStr, todayStr, tomorrowStr, includeTomorrow = true) {
  const ymdSet = new Set([shiftYmd(yesterdayStr, 0), shiftYmd(todayStr, 0)]);
  if (includeTomorrow) ymdSet.add(shiftYmd(tomorrowStr, 0));
  const ymds = Array.from(ymdSet);

  const perLeague = await Promise.all(
    NOTIFY_LEAGUES.map(async (league) => {
      const batches = await Promise.all(ymds.map((ymd) => fetchEspnLeagueDay(league, ymd)));
      const seen = new Set();
      const merged = [];
      batches.flat().forEach((m) => {
        if (seen.has(m.id)) return;
        seen.add(m.id);
        merged.push(m);
      });
      return merged;
    })
  );

  const yesterdayEveningResults = [];
  const todayMatches = [];
  const tomorrowMatches = [];

  perLeague.flat().forEach((m) => {
    const vnKey = toVietnamDateKey(m.dateIso);
    const vnHour = getVietnamHour(m.dateIso);
    if (vnKey === yesterdayStr && m.isFinished && vnHour >= 12) {
      yesterdayEveningResults.push({ ...m, isYesterday: true, vnDateKey: yesterdayStr });
    } else if (vnKey === todayStr) {
      todayMatches.push({ ...m, isYesterday: false, vnDateKey: todayStr });
    } else if (includeTomorrow && vnKey === tomorrowStr) {
      tomorrowMatches.push({ ...m, isYesterday: false, vnDateKey: tomorrowStr });
    }
  });

  return {
    yesterdayEveningResults: sortMatches(yesterdayEveningResults),
    todayMatches: sortMatches(todayMatches),
    tomorrowMatches: sortMatches(tomorrowMatches),
  };
}

function buildSectionLines(section) {
  const lines = [];
  const header = section.textTitle || `${section.label} (${formatVnDateHuman(section.dateStr)})`;
  lines.push(`**${header} — ${section.matches.length} trận**`);
  if (section.matches.length === 0) {
    lines.push("- Không có trận đấu nào thuộc các giải theo dõi.");
    return lines;
  }

  const byLeague = new Map();
  section.matches.forEach((m) => {
    if (!byLeague.has(m.leagueKey)) {
      byLeague.set(m.leagueKey, { name: m.leagueName, priority: m.leaguePriority, items: [] });
    }
    byLeague.get(m.leagueKey).items.push(m);
  });

  const sortedLeagues = Array.from(byLeague.values()).sort((a, b) => a.priority - b.priority);
  sortedLeagues.forEach((g) => {
    lines.push("");
    lines.push(`**${g.name} (${g.items.length})**`);
    g.items.forEach((m) => {
      const t = formatVnTime(m.dateIso);
      const dayTag = m.isYesterday && m.vnDateKey ? `${formatVnDayMonth(m.vnDateKey)} ` : "";
      const isMu = /man utd|manchester united/i.test(`${m.home} ${m.away}`);
      const muMark = isMu ? " {red}[MU]{/red}" : "";
      if (m.isFinished) {
        lines.push(`- ${dayTag}${t} (FT) **${m.home} ${m.homeScore}-${m.awayScore} ${m.away}**${muMark}`);
      } else if (m.isLive) {
        lines.push(`- {red}LIVE{/red} **${m.home} ${m.homeScore ?? 0}-${m.awayScore ?? 0} ${m.away}**${muMark}`);
      } else {
        lines.push(`- ${t} | **${m.home} vs ${m.away}**${muMark}${m.oddsText}`);
      }
    });
  });

  return lines;
}

/**
 * Split long message into chunks <= 1850 chars (Zalo Bot limit is 2000 chars per sendMessage)
 */
function chunkLinesForZalo(lines, maxLen = 1850) {
  const chunks = [];
  let cur = "";
  for (const line of lines) {
    const candidate = cur ? `${cur}\n${line}` : line;
    if (candidate.length > maxLen && cur) {
      chunks.push(cur);
      cur = line;
    } else {
      cur = candidate;
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

function buildResultsSectionMeta(yesterdayEveningResults, todayFinished, yesterdayStr, todayStr) {
  const combined = sortMatches([...yesterdayEveningResults, ...todayFinished]);
  const hasYesterday = yesterdayEveningResults.length > 0;
  const hasToday = todayFinished.length > 0;

  if (hasYesterday && hasToday) {
    return {
      badge: "KẾT QUẢ",
      label: "TỐI QUA & SÁNG NAY",
      title: `KẾT QUẢ · TỐI ${formatVnDayMonth(yesterdayStr)} – SÁNG ${formatVnDayMonth(todayStr)}`,
      textTitle: `KẾT QUẢ TỐI ${formatVnDayMonth(yesterdayStr)} & SÁNG ${formatVnDayMonth(todayStr)}`,
      dateStr: todayStr,
      matches: combined,
    };
  }
  if (hasYesterday) {
    return {
      badge: "KẾT QUẢ",
      label: "TỐI QUA",
      title: `KẾT QUẢ · TỐI QUA (${formatVnShortDate(yesterdayStr)})`,
      textTitle: `KẾT QUẢ TỐI QUA (${formatVnDateHuman(yesterdayStr)})`,
      dateStr: yesterdayStr,
      matches: combined,
    };
  }
  return {
    badge: "KẾT QUẢ",
    label: "HÔM NAY",
    title: `KẾT QUẢ · ${formatVnShortDate(todayStr)}`,
    textTitle: `KẾT QUẢ HÔM NAY (${formatVnDateHuman(todayStr)})`,
    dateStr: todayStr,
    matches: combined,
  };
}

function getBaseVnDateStr(baseDateOverride, offsetDays) {
  if (baseDateOverride && /^\d{4}-\d{2}-\d{2}$/.test(baseDateOverride)) {
    const m = baseDateOverride.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const utc = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + offsetDays));
    return `${utc.getUTCFullYear()}-${String(utc.getUTCMonth() + 1).padStart(2, "0")}-${String(utc.getUTCDate()).padStart(2, "0")}`;
  }
  return getVietnamDateStr(offsetDays);
}

async function buildDailyDigest(dayMode = "auto", baseDateOverride = "") {
  const yesterdayStr = getBaseVnDateStr(baseDateOverride, -1);
  const todayStr = getBaseVnDateStr(baseDateOverride, 0);
  const tomorrowStr = getBaseVnDateStr(baseDateOverride, 1);

  const includeTomorrow = dayMode !== "today";
  const { yesterdayEveningResults, todayMatches, tomorrowMatches } = await fetchMatchesWindow(
    yesterdayStr,
    todayStr,
    tomorrowStr,
    includeTomorrow
  );

  const todayFinished = todayMatches.filter((m) => m.isFinished);
  const todayUpcoming = todayMatches.filter((m) => !m.isFinished);
  const recentResults = sortMatches([...yesterdayEveningResults, ...todayFinished]);
  const tomorrowUpcoming = tomorrowMatches.filter((m) => !m.isFinished);
  const tomorrowEarlyUpcoming = tomorrowUpcoming.filter((m) => {
    const hr = getVietnamHour(m.dateIso);
    return hr >= 0 && hr < 12;
  });

  const sections = [];
  let resolvedDay = dayMode;

  if (dayMode === "today") {
    if (recentResults.length > 0) {
      sections.push(buildResultsSectionMeta(yesterdayEveningResults, todayFinished, yesterdayStr, todayStr));
    }
    if (todayUpcoming.length > 0) {
      sections.push({
        badge: "LỊCH THI ĐẤU",
        label: "HÔM NAY",
        title: `LỊCH THI ĐẤU · HÔM NAY (${formatVnShortDate(todayStr)})`,
        textTitle: `LỊCH THI ĐẤU HÔM NAY (${formatVnDateHuman(todayStr)})`,
        dateStr: todayStr,
        matches: todayUpcoming,
      });
    }
    if (sections.length === 0) {
      sections.push({
        badge: "LỊCH THI ĐẤU",
        label: "HÔM NAY",
        title: `HÔM NAY · ${formatVnShortDate(todayStr)}`,
        textTitle: `HÔM NAY (${formatVnDateHuman(todayStr)})`,
        dateStr: todayStr,
        matches: [],
      });
    }
  } else if (dayMode === "tomorrow") {
    sections.push({
      badge: "LỊCH THI ĐẤU",
      label: "NGÀY MAI",
      title: `LỊCH THI ĐẤU · NGÀY MAI (${formatVnShortDate(tomorrowStr)})`,
      textTitle: `NGÀY MAI (${formatVnDateHuman(tomorrowStr)})`,
      dateStr: tomorrowStr,
      matches: tomorrowMatches,
    });
  } else if (dayMode === "both") {
    if (recentResults.length > 0) {
      sections.push(buildResultsSectionMeta(yesterdayEveningResults, todayFinished, yesterdayStr, todayStr));
    }
    if (todayUpcoming.length > 0) {
      sections.push({
        badge: "LỊCH THI ĐẤU",
        label: "HÔM NAY",
        title: `LỊCH THI ĐẤU · HÔM NAY (${formatVnShortDate(todayStr)})`,
        textTitle: `LỊCH THI ĐẤU HÔM NAY (${formatVnDateHuman(todayStr)})`,
        dateStr: todayStr,
        matches: todayUpcoming,
      });
    }
    if (tomorrowMatches.length > 0 || sections.length === 0) {
      sections.push({
        badge: "LỊCH THI ĐẤU",
        label: "NGÀY MAI",
        title: `LỊCH THI ĐẤU · NGÀY MAI (${formatVnShortDate(tomorrowStr)})`,
        textTitle: `NGÀY MAI (${formatVnDateHuman(tomorrowStr)})`,
        dateStr: tomorrowStr,
        matches: tomorrowMatches,
      });
    }
  } else {
    // Smart "auto" mode (designed for 05:45 AM VN daily digest):
    // 1. Always include finished results from yesterday afternoon/evening (>=12:00 VN) + early this morning.
    // 2. Include today's upcoming matches (plus tonight's late-night / early-tomorrow <12:00 VN matches if any).
    // 3. If today has no upcoming matches and tomorrow has matches, include tomorrow's schedule.
    if (recentResults.length > 0) {
      sections.push(buildResultsSectionMeta(yesterdayEveningResults, todayFinished, yesterdayStr, todayStr));
    }
    if (todayUpcoming.length > 0) {
      sections.push({
        badge: "LỊCH THI ĐẤU",
        label: "HÔM NAY",
        title: `LỊCH THI ĐẤU · HÔM NAY (${formatVnShortDate(todayStr)})`,
        textTitle: `LỊCH THI ĐẤU HÔM NAY (${formatVnDateHuman(todayStr)})`,
        dateStr: todayStr,
        matches: todayUpcoming,
      });
      if (tomorrowEarlyUpcoming.length > 0) {
        sections.push({
          badge: "LỊCH THI ĐẤU",
          label: "RẠNG SÁNG MAI",
          title: `LỊCH THI ĐẤU · RẠNG SÁNG ${formatVnDayMonth(tomorrowStr)}`,
          textTitle: `RẠNG SÁNG MAI (${formatVnDateHuman(tomorrowStr)})`,
          dateStr: tomorrowStr,
          matches: tomorrowEarlyUpcoming,
        });
      }
    } else if (tomorrowUpcoming.length > 0) {
      sections.push({
        badge: "LỊCH THI ĐẤU",
        label: "NGÀY MAI",
        title: `LỊCH THI ĐẤU · NGÀY MAI (${formatVnShortDate(tomorrowStr)})`,
        textTitle: `NGÀY MAI (${formatVnDateHuman(tomorrowStr)})`,
        dateStr: tomorrowStr,
        matches: tomorrowUpcoming,
      });
    }

    if (sections.length === 0) {
      resolvedDay = "empty";
      sections.push({
        badge: "LỊCH THI ĐẤU",
        label: "HÔM NAY",
        title: `HÔM NAY · ${formatVnShortDate(todayStr)}`,
        textTitle: `HÔM NAY (${formatVnDateHuman(todayStr)})`,
        dateStr: todayStr,
        matches: [],
      });
    } else if (recentResults.length > 0 && (todayUpcoming.length > 0 || tomorrowUpcoming.length > 0)) {
      resolvedDay = "results_and_schedule";
    } else if (recentResults.length > 0) {
      resolvedDay = "results";
    } else if (todayUpcoming.length > 0) {
      resolvedDay = "today";
    } else {
      resolvedDay = "tomorrow";
    }
  }

  const lines = [];
  sections.forEach((sec, idx) => {
    if (idx > 0) {
      lines.push("");
      lines.push("---");
      lines.push("");
    }
    lines.push(...buildSectionLines(sec));
  });

  const totalMatches = sections.reduce((acc, s) => acc + s.matches.length, 0);
  const fullText = lines.join("\n");
  const chunks = chunkLinesForZalo(lines, 1850);

  return {
    dayMode,
    resolvedDay,
    yesterdayStr,
    todayStr,
    tomorrowStr,
    yesterdayEveningCount: yesterdayEveningResults.length,
    todayCount: todayMatches.length,
    tomorrowCount: tomorrowMatches.length,
    totalMatches,
    sections,
    fullText,
    chunks,
  };
}

async function callZaloGetMe(botToken) {
  const url = `https://bot-api.zaloplatforms.com/bot${encodeURIComponent(botToken)}/getMe`;
  const resp = await fetch(url, { method: "GET" });
  const data = await resp.json().catch(() => ({ ok: false, description: `HTTP ${resp.status}` }));
  return { httpStatus: resp.status, data };
}

async function sendZaloMessage({ botToken, chatId, text, apiMode = "bot" }) {
  if (apiMode === "oa") {
    // Official Zalo OA API v3.0 (https://developers.zalo.me/docs/official-account/tin-nhan/tin-tu-van/gui-tin-tu-van-dang-van-ban)
    const plainText = text
      .replace(/\{(?:red|green|orange|yellow|big|underline)\}/g, "")
      .replace(/\{\/(?:red|green|orange|yellow|big|underline)\}/g, "")
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/_(.*?)_/g, "$1")
      .replace(/^#+\s*/gm, "");
    const resp = await fetch("https://openapi.zalo.me/v3.0/oa/message/cs", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        access_token: botToken,
      },
      body: JSON.stringify({
        recipient: { user_id: String(chatId).trim() },
        message: { text: plainText.slice(0, 2000) },
      }),
    });
    const data = await resp.json().catch(() => ({ error: resp.status, message: "Invalid JSON" }));
    return { ok: data.error === 0, httpStatus: resp.status, data };
  }

  // Official Zalo Bot Platform API (https://docs.zaloplatforms.com/docs/BOT/apis/sendMessage)
  const url = `https://bot-api.zaloplatforms.com/bot${encodeURIComponent(botToken)}/sendMessage`;
  const resp = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: String(chatId).trim(),
      parse_mode: "markdown",
      text: text.slice(0, 2000),
    }),
  });
  const data = await resp.json().catch(() => ({ ok: false, description: `HTTP ${resp.status}` }));
  return { ok: Boolean(data.ok), httpStatus: resp.status, data };
}

/**
 * Official Zalo Bot Platform sendPhoto API (multipart/form-data PNG upload, up to 10MB)
 * Docs: https://docs.zaloplatforms.com/docs/BOT/apis/sendPhoto
 */
async function sendZaloPhoto({ botToken, chatId, pngBuffer, caption = "" }) {
  const url = `https://bot-api.zaloplatforms.com/bot${encodeURIComponent(botToken)}/sendPhoto`;
  const form = new FormData();
  form.append("chat_id", String(chatId).trim());
  form.append("photo", new Blob([pngBuffer], { type: "image/png" }), "lich-thi-dau.png");
  if (caption) {
    form.append("caption", caption.slice(0, 2000));
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const resp = await fetch(url, {
      method: "POST",
      body: form,
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    const data = await resp.json().catch(() => ({ ok: false, description: `HTTP ${resp.status}` }));
    return { ok: Boolean(data.ok), httpStatus: resp.status, data };
  } catch (err) {
    clearTimeout(timer);
    return { ok: false, httpStatus: 0, data: { ok: false, description: err?.message || "Network error" } };
  }
}

async function sendDigestToRecipients({ botToken, chatIds, digest, apiMode, sendMode = "image" }) {
  const results = [];
  const wantImage = sendMode !== "text" && apiMode === "bot";
  let pngBuffer = null;
  let renderError = null;

  if (wantImage) {
    try {
      pngBuffer = await renderDigestPng(digest);
    } catch (err) {
      renderError = err?.message || "Image render failed";
    }
  }

  for (const chatId of chatIds) {
    const maskedId = chatId.length > 6 ? `${chatId.slice(0, 3)}***${chatId.slice(-3)}` : "***";

    if (pngBuffer) {
      const photoRes = await sendZaloPhoto({
        botToken,
        chatId,
        pngBuffer,
      });
      if (photoRes.ok) {
        results.push({
          chatId: maskedId,
          format: "image",
          imageBytes: pngBuffer.length,
          part: 1,
          totalParts: 1,
          ok: true,
          httpStatus: photoRes.httpStatus,
          error: null,
          messageId: photoRes.data?.result?.message_id || null,
        });
        continue;
      }
      // Fall back to text if sendPhoto fails so the alert is still delivered
      const fallbackErr = photoRes.data?.description || photoRes.data?.message || `Photo error ${photoRes.httpStatus}`;
      for (let i = 0; i < digest.chunks.length; i++) {
        const res = await sendZaloMessage({
          botToken,
          chatId,
          text: digest.chunks[i],
          apiMode,
        });
        results.push({
          chatId: maskedId,
          format: "text_fallback",
          photoError: fallbackErr,
          part: i + 1,
          totalParts: digest.chunks.length,
          ok: res.ok,
          httpStatus: res.httpStatus,
          error: res.ok ? null : res.data?.description || res.data?.message || `Error ${res.httpStatus}`,
          messageId: res.data?.result?.message_id || res.data?.data?.message_id || null,
        });
      }
      continue;
    }

    for (let i = 0; i < digest.chunks.length; i++) {
      const res = await sendZaloMessage({
        botToken,
        chatId,
        text: digest.chunks[i],
        apiMode,
      });
      results.push({
        chatId: maskedId,
        format: renderError ? "text_fallback" : "text",
        ...(renderError ? { photoError: renderError } : {}),
        part: i + 1,
        totalParts: digest.chunks.length,
        ok: res.ok,
        httpStatus: res.httpStatus,
        error: res.ok ? null : res.data?.description || res.data?.message || `Error ${res.httpStatus}`,
        messageId: res.data?.result?.message_id || res.data?.data?.message_id || null,
      });
    }
  }
  return results;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  const method = (req.method || "GET").toUpperCase();

  // 0. Live PNG image preview endpoint (safe, read-only, returns image/png directly)
  if (method === "GET" && String(req.query.preview || "") === "image") {
    const dayMode = ["auto", "today", "tomorrow", "both"].includes(String(req.query.day || ""))
      ? String(req.query.day)
      : process.env.ZALO_TARGET_DAY || "auto";
    const dateOverride = String(req.query.date || "").trim();
    try {
      const digest = await buildDailyDigest(dayMode, dateOverride);
      const pngBuffer = await renderDigestPng(digest);
      res.setHeader("Content-Type", "image/png");
      res.setHeader("Content-Disposition", `inline; filename="lich-thi-dau-${digest.todayStr}.png"`);
      return res.status(200).send(pngBuffer);
    } catch (err) {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      return res.status(500).json({ ok: false, error: err?.message || "Failed to render PNG image" });
    }
  }

  res.setHeader("Content-Type", "application/json; charset=utf-8");

  // 1. Status check (no secrets exposed)
  if (method === "GET" && String(req.query.status || "") === "1") {
    const now = new Date();
    const vnNow = new Date(now.getTime() + VN_OFFSET_MS);
    return res.status(200).json({
      ok: true,
      cronScheduleUtc: "45 22 * * *",
      cronScheduleVn: "05:45 hàng ngày (Asia/Ho_Chi_Minh)",
      cronProvider: "cron-job.org",
      serverTimeVn: `${getVietnamDateStr(0)} ${String(vnNow.getUTCHours()).padStart(2, "0")}:${String(vnNow.getUTCMinutes()).padStart(2, "0")} VN`,
      skipWhenEmpty: String(process.env.ZALO_SKIP_EMPTY ?? "1") !== "0",
      configured: Boolean(process.env.ZALO_BOT_TOKEN && process.env.ZALO_CHAT_ID),
      hasToken: Boolean(process.env.ZALO_BOT_TOKEN),
      hasChatId: Boolean(process.env.ZALO_CHAT_ID),
      hasCronSecret: Boolean(process.env.CRON_SECRET),
      defaultDayMode: process.env.ZALO_TARGET_DAY || "auto",
      defaultSendMode: process.env.ZALO_SEND_MODE === "text" ? "text" : "image",
      defaultApiMode: process.env.ZALO_API_MODE || "bot",
    });
  }

  // 2. Preview endpoint (safe, read-only, no Zalo send)
  if (method === "GET" && String(req.query.preview || "") === "1") {
    const dayMode = ["auto", "today", "tomorrow", "both"].includes(String(req.query.day || ""))
      ? String(req.query.day)
      : process.env.ZALO_TARGET_DAY || "auto";
    const dateOverride = String(req.query.date || "").trim();
    const digest = await buildDailyDigest(dayMode, dateOverride);
    return res.status(200).json({ ok: true, preview: true, ...digest });
  }

  // 3. POST actions from UI (preview / test_bot / send_now)
  if (method === "POST") {
    let body = req.body || {};
    if (typeof body === "string") {
      try {
        body = JSON.parse(body);
      } catch (_) {
        return res.status(400).json({ ok: false, error: "Invalid JSON body" });
      }
    }

    const action = String(body.action || "preview").trim();
    const dayMode = ["auto", "today", "tomorrow", "both"].includes(String(body.dayMode || ""))
      ? String(body.dayMode)
      : process.env.ZALO_TARGET_DAY || "auto";
    const apiMode = body.apiMode === "oa" ? "oa" : process.env.ZALO_API_MODE === "oa" ? "oa" : "bot";
    const sendMode = body.sendMode === "text" ? "text" : body.sendMode === "image" ? "image" : process.env.ZALO_SEND_MODE === "text" ? "text" : "image";

    if (action === "preview") {
      const digest = await buildDailyDigest(dayMode);
      return res.status(200).json({ ok: true, preview: true, ...digest });
    }

    const botToken = String(body.botToken || process.env.ZALO_BOT_TOKEN || "").trim();
    if (!botToken) {
      return res.status(400).json({
        ok: false,
        error: "Thiếu Zalo Bot Token. Vui lòng nhập Bot Token hoặc cấu hình biến môi trường ZALO_BOT_TOKEN trên Vercel.",
      });
    }

    if (action === "test_bot") {
      if (apiMode === "oa") {
        return res.status(200).json({
          ok: true,
          note: "Chế độ Zalo OA v3 sẵn sàng — hãy bấm 'Gửi thử ngay' cùng user_id để xác nhận gửi tin.",
        });
      }
      const me = await callZaloGetMe(botToken);
      return res.status(me.data?.ok ? 200 : 400).json({
        ok: Boolean(me.data?.ok),
        bot: me.data?.result || null,
        error: me.data?.ok ? null : me.data?.description || `Zalo API HTTP ${me.httpStatus}`,
      });
    }

    if (action === "send_now") {
      const rawChats = String(body.chatId || process.env.ZALO_CHAT_ID || "").trim();
      const chatIds = rawChats
        .split(/[\s,;]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (chatIds.length === 0) {
        return res.status(400).json({
          ok: false,
          error: "Thiếu Chat ID. Vui lòng nhập chat_id người nhận/nhóm hoặc cấu hình ZALO_CHAT_ID trên Vercel.",
        });
      }

      const digest = await buildDailyDigest(dayMode);
      const deliveries = await sendDigestToRecipients({
        botToken,
        chatIds,
        digest,
        apiMode,
        sendMode,
      });
      const allOk = deliveries.length > 0 && deliveries.every((d) => d.ok);
      return res.status(allOk ? 200 : 502).json({
        ok: allOk,
        dayMode: digest.dayMode,
        resolvedDay: digest.resolvedDay,
        sendMode,
        totalMatches: digest.totalMatches,
        chunksSent: deliveries.length,
        deliveries,
        error: allOk ? null : deliveries.find((d) => !d.ok)?.error || "Gửi Zalo thất bại",
      });
    }

    return res.status(400).json({ ok: false, error: `Unsupported action: ${action}` });
  }

  // 4. GET Cron execution (triggered daily at 22:45 UTC === 05:45 VN by GitHub Actions)
  if (method === "GET") {
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret) {
      const auth = String(req.headers.authorization || "");
      if (auth !== `Bearer ${cronSecret}`) {
        return res.status(401).json({ ok: false, error: "Unauthorized cron request" });
      }
    }

    const botToken = String(process.env.ZALO_BOT_TOKEN || "").trim();
    const rawChats = String(process.env.ZALO_CHAT_ID || "").trim();
    const chatIds = rawChats
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (!botToken || chatIds.length === 0) {
      return res.status(400).json({
        ok: false,
        error: "Missing ZALO_BOT_TOKEN or ZALO_CHAT_ID environment variables in Vercel",
      });
    }

    const dayMode = ["auto", "today", "tomorrow", "both"].includes(String(req.query.day || ""))
      ? String(req.query.day)
      : process.env.ZALO_TARGET_DAY || "auto";
    const apiMode = process.env.ZALO_API_MODE === "oa" ? "oa" : "bot";
    const sendMode = req.query.format === "text"
      ? "text"
      : req.query.format === "image"
      ? "image"
      : process.env.ZALO_SEND_MODE === "text"
      ? "text"
      : "image";

    const digest = await buildDailyDigest(dayMode);
    if (digest.totalMatches === 0 && String(process.env.ZALO_SKIP_EMPTY ?? "1") !== "0") {
      return res.status(200).json({
        ok: true,
        skipped: true,
        reason: "No matches or results today or tomorrow",
      });
    }

    const deliveries = await sendDigestToRecipients({
      botToken,
      chatIds,
      digest,
      apiMode,
      sendMode,
    });
    const allOk = deliveries.length > 0 && deliveries.every((d) => d.ok);
    return res.status(allOk ? 200 : 502).json({
      ok: allOk,
      triggeredAt: new Date().toISOString(),
      dayMode: digest.dayMode,
      resolvedDay: digest.resolvedDay,
      sendMode,
      totalMatches: digest.totalMatches,
      deliveries,
    });
  }

  return res.status(405).json({ ok: false, error: "Method not allowed" });
}
