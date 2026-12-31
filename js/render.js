/**
 * UI Renderers for WILLIAM HIEU SoccerData Platform (UI/UX Pro Max).
 * Features:
 *  - Consistent Lucide SVG Iconography (zero raw emojis in UI chrome)
 *  - Clean 2-column Fixtures Odds Matrix (Kèo cả trận & Tài / Xỉu)
 *  - Dixon-Coles xG AI Match Prediction Cards, Simulator & Match Center Modal
 *  - Standings (left-edge zone indicators), Deep xG Analytics (aria-sort SVG chevrons),
 *    Splits, Match History, Player Leaders, Multi-League Hub & Shimmer Skeletons
 */
window.WH_RENDER = (() => {
  const { LEAGUES, LEAGUE_MAP, getShortClubName, isManUnited } = window.WH_CONFIG;

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // =========================================================================
  // UNIFIED LUCIDE-STYLE SVG ICON SYSTEM (1.9px stroke, consistent geometry)
  // =========================================================================
  const ICON_PATHS = {
    sparkles:
      '<path d="M12 3l1.8 4.8L18.6 9.6l-4.8 1.8L12 16.2l-1.8-4.8L5.4 9.6l4.8-1.8L12 3z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z"/>',
    chart:
      '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
    trophy:
      '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    odds:
      '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    clock:
      '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    users:
      '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    ball:
      '<circle cx="12" cy="12" r="9.5"/><polygon points="12 7.5 16 10.4 14.5 15 9.5 15 8 10.4 12 7.5"/>',
    pin:
      '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    flame:
      '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    swap:
      '<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>',
    home:
      '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    plane:
      '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
    history:
      '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    target:
      '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    award:
      '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
    scale:
      '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
    plug:
      '<path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>',
    calendar:
      '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    globe:
      '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    chevronUp: '<path d="m18 15-6-6-6 6"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronsUpDown: '<path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/>',
    sub:
      '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    arrowDownRight: '<path d="m7 7 10 10"/><path d="M17 7v10H7"/>',
    arrowUpRight: '<path d="M7 17 17 7"/><path d="M7 7h10v10"/>',
    shield:
      '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    info:
      '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    alert:
      '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    grid:
      '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  };

  function icon(name, size = 15, extraClass = "") {
    const path = ICON_PATHS[name] || ICON_PATHS.info;
    return `<svg class="ui-icon ${extraClass}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  }

  function formatVnTime(isoStr) {
    const ts = Date.parse(isoStr);
    if (!Number.isFinite(ts)) return { time: "--:--", date: "--/--", full: "--:--" };
    const vn = new Date(ts + 7 * 3600 * 1000);
    const pad = (n) => String(n).padStart(2, "0");
    const time = `${pad(vn.getUTCHours())}:${pad(vn.getUTCMinutes())}`;
    const date = `${pad(vn.getUTCDate())}-${pad(vn.getUTCMonth() + 1)}`;
    return { time, date, full: `${date} ${time}` };
  }

  function teamLogoHtml(logo, name, small = false) {
    const initials = (name || "FC")
      .split(/\s+/)
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
    const imgCls = small ? "sb-team-logo" : "team-logo";
    const fbCls = small ? "sb-team-logo-fb" : "team-logo-fallback";
    if (!logo) {
      return `<div class="${fbCls}" aria-hidden="true">${esc(initials)}</div>`;
    }
    return `<img class="${imgCls}" src="${esc(logo)}" alt="${esc(name)}" loading="lazy" onerror="this.outerHTML='<div class=\\'${fbCls}\\' aria-hidden=\\'true\\'>${esc(initials)}</div>'" />`;
  }

  function formDotsHtml(formStr) {
    if (!formStr) return `<span style="color:var(--ink-faint)">—</span>`;
    const chars = String(formStr)
      .toUpperCase()
      .replace(/[^WDL]/g, "")
      .slice(-5)
      .split("");
    if (chars.length === 0) return `<span style="color:var(--ink-faint)">—</span>`;
    const labelMap = { W: "T", D: "H", L: "B" };
    const titleMap = { W: "Thắng", D: "Hòa", L: "Bại" };
    return `<div class="form-dots" aria-label="Phong độ 5 trận gần nhất">${chars
      .map(
        (c) =>
          `<span class="f-dot ${c}" title="${titleMap[c]}">${labelMap[c]}</span>`
      )
      .join("")}</div>`;
  }

  // =========================================================================
  // SHIMMER SKELETON LOADERS (Progressive Loading — UI/UX Pro Max)
  // =========================================================================
  function renderSkeleton(viewType = "matches", title = "Đang đồng bộ dữ liệu SoccerData...", sub = "") {
    const statusBar = `
      <div class="skeleton-status-bar" role="status" aria-live="polite">
        <div class="spinner" style="width:18px;height:18px;border-width:2.5px;flex-shrink:0"></div>
        <div style="min-width:0">
          <strong>${esc(title)}</strong>
          ${sub ? `<span style="margin-left:6px;color:var(--ink-faint)">${esc(sub)}</span>` : ""}
        </div>
      </div>
    `;

    if (viewType === "standings" || viewType === "analytics") {
      return `
        <div class="skeleton-stack">
          ${statusBar}
          <div class="kpi-grid">
            ${[1, 2, 3, 4]
              .map(
                () => `
              <div class="kpi-card">
                <div class="skel" style="height:11px;width:62%"></div>
                <div class="skel" style="height:24px;width:48%;margin-top:6px"></div>
                <div class="skel" style="height:11px;width:75%;margin-top:4px"></div>
              </div>
            `
              )
              .join("")}
          </div>
          <div class="skeleton-card">
            <div class="skeleton-card-head">
              <div class="skel" style="height:18px;width:220px"></div>
              <div class="skel" style="height:28px;width:120px"></div>
            </div>
            ${[1, 2, 3, 4, 5, 6]
              .map(
                () => `
              <div class="skeleton-row">
                <div style="display:flex;align-items:center;gap:10px;flex:1">
                  <div class="skel" style="height:18px;width:24px"></div>
                  <div class="skel skel-circle" style="height:22px;width:22px"></div>
                  <div class="skel" style="height:15px;width:130px"></div>
                </div>
                <div class="skel" style="height:15px;width:180px"></div>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      `;
    }

    if (viewType === "ai" || viewType === "overview") {
      return `
        <div class="skeleton-stack">
          ${statusBar}
          <div class="overview-grid">
            ${[1, 2, 3, 4]
              .map(
                () => `
              <div class="skeleton-card" style="padding:16px;display:flex;flex-direction:column;gap:12px">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <div class="skel" style="height:16px;width:150px"></div>
                  <div class="skel" style="height:20px;width:70px;border-radius:999px"></div>
                </div>
                <div class="skel" style="height:48px;width:100%;border-radius:10px"></div>
                <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">
                  <div class="skel" style="height:44px"></div>
                  <div class="skel" style="height:44px"></div>
                  <div class="skel" style="height:44px"></div>
                </div>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      `;
    }

    // Default: Matches skeleton
    return `
      <div class="skeleton-stack">
        ${statusBar}
        ${[1, 2]
          .map(
            () => `
          <div class="skeleton-card">
            <div class="skeleton-card-head">
              <div style="display:flex;align-items:center;gap:9px">
                <div class="skel skel-circle" style="height:22px;width:22px"></div>
                <div class="skel" style="height:16px;width:160px"></div>
              </div>
              <div class="skel" style="height:14px;width:170px"></div>
            </div>
            ${[1, 2, 3]
              .map(
                () => `
              <div class="skeleton-row">
                <div style="display:flex;flex-direction:column;gap:8px;flex:1">
                  <div class="skel" style="height:12px;width:140px"></div>
                  <div style="display:flex;align-items:center;gap:8px">
                    <div class="skel skel-circle" style="height:22px;width:22px"></div>
                    <div class="skel" style="height:15px;width:130px"></div>
                  </div>
                  <div style="display:flex;align-items:center;gap:8px">
                    <div class="skel skel-circle" style="height:22px;width:22px"></div>
                    <div class="skel" style="height:15px;width:115px"></div>
                  </div>
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;width:190px;flex-shrink:0">
                  <div class="skel" style="height:44px;border-radius:10px"></div>
                  <div class="skel" style="height:44px;border-radius:10px"></div>
                  <div class="skel" style="height:44px;border-radius:10px"></div>
                  <div class="skel" style="height:44px;border-radius:10px"></div>
                </div>
              </div>
            `
              )
              .join("")}
          </div>
        `
          )
          .join("")}
      </div>
    `;
  }

  function renderMuBanner(match) {
    if (!match.isFinished || match.home.score === null || match.away.score === null) {
      return "";
    }
    const homeIsMu = isManUnited(match.home.name);
    const awayIsMu = isManUnited(match.away.name);
    if (!homeIsMu && !awayIsMu) return "";

    const muGoals = homeIsMu ? match.home.score : match.away.score;
    const oppGoals = homeIsMu ? match.away.score : match.home.score;

    if (muGoals > oppGoals) {
      return `
        <div class="mu-banner win">
          <div class="mu-banner-icon">${icon("trophy", 16)}</div>
          <div>
            <div class="mu-banner-title">GÁY LÊN ANH EM MANUCIAN! MU CHIẾN THẮNG</div>
            <div>Quỷ Đỏ giành trọn 3 điểm — anh em tự tin bước ra khỏi hang hít thở khí trời nhé!</div>
          </div>
        </div>
      `;
    }
    if (muGoals < oppGoals) {
      return `
        <div class="mu-banner lose">
          <div class="mu-banner-icon">${icon("alert", 16)}</div>
          <div>
            <div class="mu-banner-title" style="color:#fca5a5">BÁO ĐỘNG ĐỎ: MỜI ANH EM MU VÀO HANG!</div>
            <div>Quỷ Đỏ vừa nhận thất bại — cửa hang đã mở điều hòa hai chiều, mời anh em điểm danh trật tự!</div>
          </div>
        </div>
      `;
    }
    return `
      <div class="mu-banner draw">
        <div class="mu-banner-icon">${icon("shield", 16)}</div>
        <div>
          <div class="mu-banner-title">MU CHIA ĐIỂM: ĐỨNG HÓNG GIÓ CỬA HANG</div>
          <div>1 điểm bỏ túi — tạm thời một chân trong hang, một chân ngoài hang nghe ngóng tình hình nhé!</div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // 1. FIXTURES & LIVE ODDS VIEW (2 COLUMNS: KÈO CẢ TRẬN & TÀI / XỈU)
  // =========================================================================
  function renderSportsbookMatchRow(match, pred) {
    const { time, date } = formatVnTime(match.dateIso);
    const homeIsMu = isManUnited(match.home.name);
    const awayIsMu = isManUnited(match.away.name);
    const isMu = homeIsMu || awayIsMu;

    const hasScore = match.home.score !== null && match.away.score !== null;
    const homeWin = hasScore && match.home.score > match.away.score;
    const awayWin = hasScore && match.away.score > match.home.score;

    const o = pred?.displayOdds || {
      isLiveBookmaker: false,
      provider: "Vịt Misu",
      homeSpreadLabel: "0",
      awaySpreadLabel: "0",
      homeSpreadOdd: "-",
      awaySpreadOdd: "-",
      overUnderLabel: "2.5",
      overOdd: "-",
      underOdd: "-",
      homeMl: "-",
      drawMl: "-",
      awayMl: "-",
    };

    let statusHtml = `<span class="kickoff-time">${icon("clock", 13)} ${esc(date)} ${esc(time)}</span>`;
    if (match.isLive) {
      statusHtml = `<span class="badge-live">LIVE ${esc(match.clock || match.statusShort)}</span>`;
    } else if (match.isFinished) {
      statusHtml = `<span class="badge-ft">${esc(match.statusShort || "FT")}</span> <span class="kickoff-time">${esc(date)} ${esc(time)}</span>`;
    }

    const aiQuickHtml = pred
      ? `<button type="button" class="ai-quick-pill" onclick="window.WH_APP.openMatchModal('${esc(match.id)}', 'ai')" title="Xem phân tích Dự đoán Vịt Misu chi tiết">
           ${icon("sparkles", 12)}
           <span>Vịt Misu: ${esc(pred.pickSide === "home" ? pred.homeName : pred.pickSide === "away" ? pred.awayName : "Hòa")} ${pred.confidencePct}% · ${esc(pred.bestScore)}</span>
         </button>`
      : "";

    const evs = match.events || [];
    const inlineEventsHtml =
      evs.length > 0
        ? `<div class="inline-events">${evs
            .slice(0, 6)
            .map((e) => {
              const glyph =
                e.type === "red_card"
                  ? `<span class="card-glyph red" aria-hidden="true"></span>`
                  : icon("ball", 13);
              const tag = e.penalty ? " (P)" : e.ownGoal ? " (OG)" : "";
              return `<span class="ev-chip ${e.type === "red_card" ? "red" : ""}">${glyph}<span>${esc(e.player || "Cầu thủ")}</span><span class="mono">${esc(e.minute)}</span>${tag}</span>`;
            })
            .join("")}</div>`
        : "";

    const aiFavHomeAh = pred && pred.ahPick.startsWith(pred.homeName);
    const aiFavOver = pred && pred.ouPick.startsWith("Tài");

    return `
      <article class="sb-match-row ${isMu ? "is-mu" : ""}" data-match-id="${esc(match.id)}">
        <div class="sb-top-bar">
          <div class="sb-top-left">
            ${statusHtml}
            ${isMu ? `<span class="badge-mu">${icon("shield", 11)} MAN UTD</span>` : ""}
            ${aiQuickHtml}
          </div>
        </div>

        <div class="sb-main-grid">
          <div class="sb-teams-col">
            <div class="sb-team-line">
              <div class="sb-team-ident">
                ${teamLogoHtml(match.home.logo, match.home.shortName, true)}
                <span class="sb-team-name ${homeWin ? "winner" : ""} ${homeIsMu ? "mu-text" : ""}" title="${esc(match.home.name)}">
                  ${esc(match.home.shortName)}
                </span>
              </div>
              ${hasScore ? `<span class="sb-score-num ${homeWin ? "win" : ""}">${match.home.score}</span>` : ""}
            </div>

            <div class="sb-team-line">
              <div class="sb-team-ident">
                ${teamLogoHtml(match.away.logo, match.away.shortName, true)}
                <span class="sb-team-name ${awayWin ? "winner" : ""} ${awayIsMu ? "mu-text" : ""}" title="${esc(match.away.name)}">
                  ${esc(match.away.shortName)}
                </span>
              </div>
              ${hasScore ? `<span class="sb-score-num ${awayWin ? "win" : ""}">${match.away.score}</span>` : ""}
            </div>

            <div class="sb-draw-meta">
              ${pred ? `<span>xG dự kiến: <strong class="mono">${pred.lambdaHome} – ${pred.lambdaAway}</strong></span>` : ""}
              ${match.round ? `<span>· ${esc(match.round)}</span>` : ""}
            </div>
          </div>

          <!-- 2 Cột Kèo: Kèo cả trận & Tài / Xỉu -->
          <div class="sb-odds-grid">
            <div class="sb-odds-col">
              <button
                type="button"
                class="odd-box ${aiFavHomeAh ? "ai-fav" : ""}"
                onclick="window.WH_APP.openMatchModal('${esc(match.id)}', 'odds')"
                title="Xem toàn bộ mốc Kèo Cả Trận"
                aria-label="Kèo cả trận ${esc(match.home.shortName)} ${esc(o.homeSpreadLabel)}, tỷ lệ ${esc(o.homeSpreadOdd)}"
              >
                <span class="odd-line">${esc(o.homeSpreadLabel)}</span>
                <span class="odd-price">${esc(o.homeSpreadOdd)}</span>
              </button>
              <button
                type="button"
                class="odd-box ${pred && !aiFavHomeAh ? "ai-fav" : ""}"
                onclick="window.WH_APP.openMatchModal('${esc(match.id)}', 'odds')"
                title="Xem toàn bộ mốc Kèo Cả Trận"
                aria-label="Kèo cả trận ${esc(match.away.shortName)} ${esc(o.awaySpreadLabel)}, tỷ lệ ${esc(o.awaySpreadOdd)}"
              >
                <span class="odd-line">${esc(o.awaySpreadLabel)}</span>
                <span class="odd-price">${esc(o.awaySpreadOdd)}</span>
              </button>
            </div>

            <div class="sb-odds-col">
              <button
                type="button"
                class="odd-box ${aiFavOver ? "ai-fav" : ""}"
                onclick="window.WH_APP.openMatchModal('${esc(match.id)}', 'odds')"
                title="Xem các mốc Tài Xỉu"
                aria-label="Kèo Tài ${esc(o.overUnderLabel)}, tỷ lệ ${esc(o.overOdd)}"
              >
                <span class="odd-line">Tài ${esc(o.overUnderLabel)}</span>
                <span class="odd-price">${esc(o.overOdd)}</span>
              </button>
              <button
                type="button"
                class="odd-box ${pred && !aiFavOver ? "ai-fav" : ""}"
                onclick="window.WH_APP.openMatchModal('${esc(match.id)}', 'odds')"
                title="Xem các mốc Tài Xỉu"
                aria-label="Kèo Xỉu ${esc(o.overUnderLabel)}, tỷ lệ ${esc(o.underOdd)}"
              >
                <span class="odd-line">Xỉu ${esc(o.overUnderLabel)}</span>
                <span class="odd-price">${esc(o.underOdd)}</span>
              </button>
            </div>
          </div>
        </div>

        <div class="sb-footer-bar ${evs.length === 0 ? "compact" : ""}">
          ${inlineEventsHtml}
          <div class="sb-actions">
            <button type="button" class="action-link accent" onclick="window.WH_APP.openMatchModal('${esc(match.id)}', 'ai')">
              ${icon("sparkles", 13)}
              <span>Dự đoán Vịt Misu</span>
            </button>
            <span class="action-sep" aria-hidden="true">·</span>
            <button type="button" class="action-link" onclick="window.WH_APP.openMatchModal('${esc(match.id)}', 'stats')">
              ${icon("chart", 13)}
              <span>Chi tiết</span>
            </button>
          </div>
        </div>

        ${renderMuBanner(match)}
      </article>
    `;
  }

  function groupSideEvents(events) {
    const groupedGoals = [];
    const byPlayer = new Map();
    const redCards = [];

    events.forEach((e) => {
      const minuteRaw = String(e.minute || "").trim();
      const tag = e.penalty ? " (P)" : e.ownGoal ? " (OG)" : "";
      const minLabel = `${minuteRaw}${tag}`.trim();

      if (e.type === "red_card") {
        redCards.push({
          type: "red_card",
          player: e.player || "Cầu thủ",
          minutes: minLabel ? [minLabel] : [],
        });
        return;
      }

      const player = e.player || "Cầu thủ";
      const key = `${player.toLowerCase()}::${e.ownGoal ? "og" : "g"}`;
      if (!byPlayer.has(key)) {
        const entry = {
          type: "goal",
          player,
          ownGoal: !!e.ownGoal,
          minutes: [],
        };
        byPlayer.set(key, entry);
        groupedGoals.push(entry);
      }
      if (minLabel) byPlayer.get(key).minutes.push(minLabel);
    });

    return [...groupedGoals, ...redCards];
  }

  function renderScorerItems(items, side) {
    if (!items.length) return "";
    return items
      .map((item) => {
        const isRed = item.type === "red_card";
        const glyph = isRed
          ? `<span class="card-glyph red" aria-hidden="true"></span>`
          : `<span class="scorer-ball" aria-hidden="true">${icon("ball", 12)}</span>`;
        const minsHtml = item.minutes.length
          ? `<span class="scorer-mins mono">${esc(item.minutes.join(", "))}</span>`
          : "";
        const nameHtml = `<span class="scorer-name">${esc(item.player)}</span>`;

        if (side === "home") {
          return `<div class="scorer-item home ${isRed ? "red" : ""}">${nameHtml}${minsHtml}${glyph}</div>`;
        }
        return `<div class="scorer-item away ${isRed ? "red" : ""}">${glyph}${nameHtml}${minsHtml}</div>`;
      })
      .join("");
  }

  function renderTeamScorersBoard(match, isOpen) {
    const evs = match.events || [];
    if (evs.length === 0) return "";
    const homeItems = groupSideEvents(evs.filter((e) => e.teamSide === "home"));
    const awayItems = groupSideEvents(evs.filter((e) => e.teamSide !== "home"));

    return `
      <div id="scorers-${esc(match.id)}" class="match-scorers-panel ${isOpen ? "" : "hidden"}" role="region" aria-label="Cầu thủ ghi bàn ${esc(match.home.shortName)} vs ${esc(match.away.shortName)}">
        <div class="scorers-col home">
          ${renderScorerItems(homeItems, "home")}
        </div>
        <div class="scorers-divider" aria-hidden="true"></div>
        <div class="scorers-col away">
          ${renderScorerItems(awayItems, "away")}
        </div>
      </div>
    `;
  }

  function renderFinishedMatchRow(match, pred) {
    const { time, date } = formatVnTime(match.dateIso);
    const homeIsMu = isManUnited(match.home.name);
    const awayIsMu = isManUnited(match.away.name);
    const isMu = homeIsMu || awayIsMu;

    const hasScore = match.home.score !== null && match.away.score !== null;
    const homeWin = hasScore && match.home.score > match.away.score;
    const awayWin = hasScore && match.away.score > match.home.score;

    const evs = match.events || [];
    const hasEvents = evs.length > 0;
    const isOpen = hasEvents && Boolean(window.WH_APP?.isScorersExpanded?.(match.id));
    const goalCount = evs.filter((e) => e.type !== "red_card").length;
    const redCount = evs.filter((e) => e.type === "red_card").length;
    const toggleLabel =
      goalCount > 0 && redCount > 0
        ? `Ghi bàn (${goalCount}) · ${redCount} thẻ đỏ`
        : goalCount > 0
        ? `Ghi bàn (${goalCount})`
        : `Thẻ đỏ (${redCount})`;

    const bodyToggleAttrs = hasEvents
      ? `class="match-body is-clickable" role="button" tabindex="0" aria-expanded="${isOpen ? "true" : "false"}" aria-controls="scorers-${esc(match.id)}" title="Bấm để xem/ẩn cầu thủ ghi bàn" onclick="window.WH_APP.toggleMatchScorers('${esc(match.id)}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window.WH_APP.toggleMatchScorers('${esc(match.id)}');}"`
      : `class="match-body"`;

    const scorersToggleHtml = hasEvents
      ? `<button
           type="button"
           class="action-link scorers-toggle-btn ${isOpen ? "is-open" : ""}"
           data-scorers-toggle="${esc(match.id)}"
           aria-expanded="${isOpen ? "true" : "false"}"
           aria-controls="scorers-${esc(match.id)}"
           onclick="window.WH_APP.toggleMatchScorers('${esc(match.id)}')"
         >
           ${icon("ball", 13)}
           <span>${esc(toggleLabel)}</span>
           <svg class="scorers-chevron" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>
         </button>`
      : "";

    return `
      <article class="match-row ${isMu ? "is-mu" : ""} ${hasEvents ? "has-scorers" : ""} ${isOpen ? "is-expanded" : ""}" data-match-id="${esc(match.id)}">
        <div class="match-top">
          <div class="match-top-left">
            <span class="badge-ft">${esc(match.statusShort || "FT")}</span>
            <span class="kickoff-time">${esc(date)} ${esc(time)}</span>
            ${match.round ? `<span style="color:var(--ink-faint)">· ${esc(match.round)}</span>` : ""}
            ${isMu ? `<span class="badge-mu">${icon("shield", 11)} MAN UTD</span>` : ""}
          </div>
          ${pred ? `<span style="font-size:0.73rem;color:var(--ink-faint)">xG mô hình: <strong class="mono" style="color:var(--ink-secondary)">${pred.lambdaHome}–${pred.lambdaAway}</strong></span>` : ""}
        </div>

        <div ${bodyToggleAttrs}>
          <div class="team-side home">
            <div style="min-width:0">
              <div class="team-name ${homeWin ? "winner" : ""} ${homeIsMu ? "mu-text" : ""}" title="${esc(match.home.name)}">
                ${esc(match.home.shortName)}
              </div>
            </div>
            ${teamLogoHtml(match.home.logo, match.home.shortName)}
          </div>

          <div class="score-center">
            <span class="score-pill finished">${match.home.score ?? 0} - ${match.away.score ?? 0}</span>
          </div>

          <div class="team-side away">
            ${teamLogoHtml(match.away.logo, match.away.shortName)}
            <div style="min-width:0">
              <div class="team-name ${awayWin ? "winner" : ""} ${awayIsMu ? "mu-text" : ""}" title="${esc(match.away.name)}">
                ${esc(match.away.shortName)}
              </div>
            </div>
          </div>
        </div>

        ${renderTeamScorersBoard(match, isOpen)}

        <div class="match-footer ${!hasEvents ? "compact" : ""}">
          ${scorersToggleHtml}
          <div class="sb-actions">
            <button type="button" class="action-link accent" onclick="window.WH_APP.openMatchModal('${esc(match.id)}', 'stats')">
              ${icon("chart", 13)}
              <span>Chi tiết</span>
            </button>
            <span class="action-sep" aria-hidden="true">·</span>
            <button type="button" class="action-link" onclick="window.WH_APP.openMatchModal('${esc(match.id)}', 'odds')">
              ${icon("odds", 13)}
              <span>Kèo</span>
            </button>
          </div>
        </div>

        ${renderMuBanner(match)}
      </article>
    `;
  }

  function renderLeagueMatchGroups(matches, predictionsMap, sportsbookMode = true) {
    if (!matches || matches.length === 0) return "";
    const groups = new Map();
    matches.forEach((m) => {
      if (!groups.has(m.leagueKey)) {
        groups.set(m.leagueKey, {
          meta: LEAGUE_MAP[m.leagueKey] || {
            key: m.leagueKey,
            name: m.leagueName,
            flag: m.leagueFlag || "",
            logo: m.leagueLogo || "",
            priority: m.leaguePriority || 99,
          },
          matches: [],
        });
      }
      groups.get(m.leagueKey).matches.push(m);
    });

    const sorted = Array.from(groups.values()).sort(
      (a, b) => (a.meta.priority || 99) - (b.meta.priority || 99)
    );

    return sorted
      .map((g) => {
        const rows = [...g.matches].sort((a, b) => {
          const aMu = isManUnited(a.home.name) || isManUnited(a.away.name) ? 1 : 0;
          const bMu = isManUnited(b.home.name) || isManUnited(b.away.name) ? 1 : 0;
          return bMu - aMu || a.timestamp - b.timestamp;
        });

        const headerRight = sportsbookMode
          ? `<div class="sb-col-headers">
               <span>Kèo cả trận</span>
               <span>Tài / Xỉu</span>
             </div>`
          : `<button type="button" class="btn-secondary" style="padding:4px 10px;min-height:28px;font-size:0.74rem" onclick="window.WH_APP.jumpToLeagueStats('${esc(g.meta.key)}')">
               <span>Thống kê giải</span>
               ${icon("arrowRight", 13)}
             </button>`;

        return `
          <section class="league-card">
            <header class="league-card-head">
              <div class="league-title-wrap">
                ${
                  g.meta.logo
                    ? `<img class="league-crest" src="${esc(g.meta.logo)}" alt="${esc(g.meta.name)}" onerror="this.style.display='none'" />`
                    : g.meta.flag
                      ? `<span class="league-flag" aria-hidden="true">${g.meta.flag}</span>`
                      : icon("trophy", 17)
                }
                <span class="league-name">${esc(g.meta.name)}</span>
                <span class="league-meta-tag">${rows.length}</span>
              </div>
              ${headerRight}
            </header>
            <div>
              ${rows
                .map((m) => {
                  const pred = predictionsMap?.get(m.id) || null;
                  return sportsbookMode
                    ? renderSportsbookMatchRow(m, pred)
                    : renderFinishedMatchRow(m, pred);
                })
                .join("")}
            </div>
          </section>
        `;
      })
      .join("");
  }

  function formatShortDate(dateStr) {
    const m = String(dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? `${m[3]}/${m[2]}` : String(dateStr || "");
  }

  function renderMatchesView({
    matches,
    predictionsMap,
    isMorning,
    dateMode,
    leagueFilter,
    vleagueFallback,
    fallbackInfo = null,
  }) {
    if (!matches || matches.length === 0) {
      if (
        leagueFilter === "VNM-V.League 1" &&
        vleagueFallback &&
        (vleagueFallback.upcoming.length > 0 || vleagueFallback.recent.length > 0)
      ) {
        return `
          <div class="alert-banner info">
            ${icon("info", 16)}
            <span>🇻🇳 Nguồn <strong>${esc(vleagueFallback.source || "SoccerData")}</strong>${vleagueFallback.sofascoreBlocked ? " (Sofascore V.League 1 tạm bị Cloudflare 403 — tự động hiển thị AFF Cup & AFC C2 từ ESPN)" : ""}</span>
          </div>
          ${
            vleagueFallback.upcoming.length > 0
              ? `<div>
                  <div class="section-header">
                    <div class="section-title-group">
                      <span class="section-dot"></span>
                      <h2 class="section-title">Việt Nam — Lịch Thi Đấu</h2>
                      <span class="count-badge">${vleagueFallback.upcoming.length} trận</span>
                    </div>
                  </div>
                  ${renderLeagueMatchGroups(vleagueFallback.upcoming, predictionsMap, true)}
                </div>`
              : ""
          }
          ${
            vleagueFallback.recent.length > 0
              ? `<div>
                  <div class="section-header">
                    <div class="section-title-group">
                      <span class="section-dot finished"></span>
                      <h2 class="section-title">Việt Nam — Kết quả gần nhất</h2>
                      <span class="count-badge">${vleagueFallback.recent.length} trận</span>
                    </div>
                  </div>
                  ${renderLeagueMatchGroups(vleagueFallback.recent, predictionsMap, false)}
                </div>`
              : ""
          }
        `;
      }
      return `
        <div class="state-card">
          <div class="state-icon-circle">${icon("calendar", 22)}</div>
          <h3 class="state-title">Không có trận đấu nào trong ngày này</h3>
          <p class="state-desc">
            Hãy chuyển sang ngày tiếp theo trên lịch hoặc mở tab <strong>Dự đoán Vịt Misu</strong> để xem toàn bộ lịch sắp tới và giả lập bất kỳ cặp đấu nào.
          </p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:6px">
            <button type="button" class="btn-primary" onclick="window.WH_APP.shiftSelectedDate(1)">
              <span>Xem ngày tiếp theo</span>
              ${icon("arrowRight", 14)}
            </button>
            <button type="button" class="btn-secondary" onclick="window.WH_APP.switchView('ai')">
              ${icon("sparkles", 14)}
              <span>Mở Dự đoán Vịt Misu</span>
            </button>
          </div>
        </div>
      `;
    }

    const fallbackBanner =
      fallbackInfo && fallbackInfo.onlyEmptyToday
        ? `<div class="alert-banner info">
             ${icon("info", 16)}
             <span>Hôm nay (<strong>${esc(formatShortDate(fallbackInfo.fromDate))}</strong>) không có trận đấu — tự động hiển thị lịch thi đấu <strong>Ngày mai (${esc(formatShortDate(fallbackInfo.toDate))})</strong>.</span>
           </div>`
        : "";

    const live = matches.filter((m) => m.isLive);
    const upcoming = matches.filter((m) => m.isUpcoming);
    const finished = matches.filter((m) => m.isFinished);

    const liveBlock =
      live.length > 0
        ? `<div>
            <div class="section-header">
              <div class="section-title-group">
                <span class="section-dot live"></span>
                <h2 class="section-title">Đang diễn ra trực tiếp</h2>
                <span class="count-badge">${live.length} trận</span>
              </div>
            </div>
            ${renderLeagueMatchGroups(live, predictionsMap, true)}
          </div>`
        : "";

    const upcomingHeading = fallbackInfo
      ? `Lịch Thi Đấu — Ngày mai (${esc(formatShortDate(fallbackInfo.toDate))})`
      : "Lịch Thi Đấu";

    const upcomingBlock =
      upcoming.length > 0
        ? `<div>
            <div class="section-header">
              <div class="section-title-group">
                <span class="section-dot"></span>
                <h2 class="section-title">${upcomingHeading}</h2>
                <span class="count-badge">${upcoming.length} trận</span>
              </div>
              <span class="section-hint">Chạm ô kèo để xem đủ mốc · Chấm xanh = Vịt Misu ưu tiên</span>
            </div>
            ${renderLeagueMatchGroups(upcoming, predictionsMap, true)}
          </div>`
        : "";

    const finishedBlock =
      finished.length > 0
        ? `<div>
            <div class="section-header">
              <div class="section-title-group">
                <span class="section-dot finished"></span>
                <h2 class="section-title">${dateMode === "today" ? "Kết quả hôm nay / đêm qua" : "Kết quả đã đấu"}</h2>
                <span class="count-badge">${finished.length} trận</span>
              </div>
            </div>
            ${renderLeagueMatchGroups(finished, predictionsMap, false)}
          </div>`
        : "";

    // Always place upcoming fixtures directly below finished results (with live matches at the very top)
    return fallbackBanner + liveBlock + finishedBlock + upcomingBlock;
  }

  // =========================================================================
  // 2. DEDICATED AI PREDICTION HUB & CUSTOM MATCH SIMULATOR
  // =========================================================================
  function renderAiPredictionCard(pred, meta = null) {
    const { time, date } = meta?.dateIso ? formatVnTime(meta.dateIso) : { time: "", date: "" };
    const o = pred.displayOdds;
    return `
      <article class="ai-pred-card">
        <div class="ai-pred-head">
          <span>
            ${meta?.leagueFlag ? `${meta.leagueFlag} ` : ""}
            <strong style="color:var(--ink-primary)">${esc(meta?.leagueName || pred.leagueName || "Giả lập Vịt Misu")}</strong>
            ${time ? ` · <span class="mono">${esc(date)} ${esc(time)}</span>` : ""}
          </span>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
            ${pred.valueBet ? `<span class="value-badge">${icon("flame", 11)} Value +${pred.valueBet.edgePct}%</span>` : ""}
            <span class="conf-badge ${pred.confidenceLevel}">Tin cậy: ${esc(pred.confidence)}</span>
          </div>
        </div>

        <div class="ai-matchup-row">
          <div class="ai-team-col">
            ${meta?.homeLogo ? teamLogoHtml(meta.homeLogo, pred.homeName, true) : ""}
            <div style="min-width:0">
              <div class="ai-team-name" title="${esc(pred.homeName)}">${esc(pred.homeName)}</div>
              <div class="ai-team-xg">xG: <strong class="mono">${pred.lambdaHome}</strong></div>
            </div>
          </div>

          <div class="ai-score-box">
            <div class="score-pill finished" style="padding:4px 13px;font-size:0.92rem">${esc(pred.bestScore)}</div>
            <div class="ai-score-caption">Tỷ số Vịt Misu</div>
          </div>

          <div class="ai-team-col away">
            <div style="min-width:0">
              <div class="ai-team-name" title="${esc(pred.awayName)}">${esc(pred.awayName)}</div>
              <div class="ai-team-xg">xG: <strong class="mono">${pred.lambdaAway}</strong></div>
            </div>
            ${meta?.awayLogo ? teamLogoHtml(meta.awayLogo, pred.awayName, true) : ""}
          </div>
        </div>

        <div>
          <div class="ai-prob-head">
            <span>Chủ thắng <strong class="mono">${pred.homePct}%</strong></span>
            <span>Hòa <strong class="mono">${pred.drawPct}%</strong></span>
            <span>Khách thắng <strong class="mono">${pred.awayPct}%</strong></span>
          </div>
          <div class="ai-prob-bar" role="img" aria-label="Xác suất Chủ thắng ${pred.homePct}%, Hòa ${pred.drawPct}%, Khách thắng ${pred.awayPct}%">
            <div class="ai-prob-seg home" style="width:${pred.homePct}%">${pred.homePct >= 14 ? `${pred.homePct}%` : ""}</div>
            <div class="ai-prob-seg draw" style="width:${pred.drawPct}%">${pred.drawPct >= 14 ? `${pred.drawPct}%` : ""}</div>
            <div class="ai-prob-seg away" style="width:${pred.awayPct}%">${pred.awayPct >= 14 ? `${pred.awayPct}%` : ""}</div>
          </div>
        </div>

        <div class="ai-picks-grid">
          <div class="ai-pick-box primary">
            <div class="ai-pick-lbl">Kèo Chính (1X2)</div>
            <div class="ai-pick-val">${esc(pred.pick1x2)}</div>
          </div>
          <div class="ai-pick-box">
            <div class="ai-pick-lbl">Kèo Cả Trận (Chấp)</div>
            <div class="ai-pick-val">${esc(pred.ahPick)}</div>
          </div>
          <div class="ai-pick-box">
            <div class="ai-pick-lbl">Tài / Xỉu</div>
            <div class="ai-pick-val">${esc(pred.ouPick)}</div>
          </div>
          <div class="ai-pick-box">
            <div class="ai-pick-lbl">2 Đội Ghi Bàn (BTTS)</div>
            <div class="ai-pick-val">${pred.bttsPct >= 50 ? `Có (${pred.bttsPct}%)` : `Không (${100 - pred.bttsPct}%)`}</div>
          </div>
        </div>

        <div>
          <div class="score-chips-label">Top 5 tỷ số có xác suất cao nhất</div>
          <div class="score-chips">
            ${pred.topScores
              .map(
                (s, i) =>
                  `<span class="score-chip ${i === 0 ? "top" : ""}">${esc(s.score)} <span style="opacity:0.74">(${s.pct}%)</span></span>`
              )
              .join("")}
          </div>
        </div>

        <ul class="ai-reasons">
          ${pred.reasons.map((r) => `<li>${esc(r)}</li>`).join("")}
        </ul>

        <div class="ai-card-footer">
          <span class="mono">Chấp ${esc(o.homeSpreadLabel)} (${esc(o.homeSpreadOdd)}) · T/X ${esc(o.overUnderLabel)} (${esc(o.overOdd)}/${esc(o.underOdd)})</span>
          ${
            meta?.matchId
              ? `<button type="button" class="btn-detail accent" onclick="window.WH_APP.openMatchModal('${esc(meta.matchId)}', 'odds')"><span>Bảng kèo chi tiết</span>${icon("arrowRight", 13)}</button>`
              : `<span class="brand-tag">${pred.usedXg ? "xG Dixon-Coles" : "Poisson + BXH"}</span>`
          }
        </div>
      </article>
    `;
  }

  function renderAiHubView({
    simLeague,
    simTeams,
    simHome,
    simAway,
    simPrediction,
    upcomingPredictions,
    leagueFilter,
    searchQuery,
  }) {
    const simLeagues = LEAGUES.filter(
      (l) => l.featured || l.key === "GER-Bundesliga" || l.key === "FRA-Ligue 1"
    );

    const simulatorHtml = `
      <section class="ai-simulator-card">
        <div class="ai-sim-header">
          <div class="ai-sim-icon-badge">${icon("sparkles", 18)}</div>
          <div>
            <h2 class="table-title">Giả Lập &amp; Dự đoán Vịt Misu (Dixon-Coles xG)</h2>
            <p class="table-sub">
              Kết hợp dữ liệu thật mùa 2026/27: Expected Goals (xG/xGA), phân tách Sân nhà/Sân khách, phong độ 5 trận gần nhất và tỷ lệ nhà cái.
            </p>
          </div>
        </div>

        <div class="ai-sim-controls">
          <div class="ai-field">
            <label for="sim-league">Giải đấu</label>
            <select id="sim-league" class="ai-select" onchange="window.WH_APP.setSimLeague(this.value)">
              ${simLeagues
                .map(
                  (l) =>
                    `<option value="${l.key}" ${simLeague === l.key ? "selected" : ""}>${l.flag} ${esc(l.name)}</option>`
                )
                .join("")}
            </select>
          </div>

          <div class="ai-field">
            <label for="sim-home">Đội chủ nhà (Sân nhà)</label>
            <select id="sim-home" class="ai-select" onchange="window.WH_APP.setSimHome(this.value)">
              ${simTeams
                .map(
                  (t) =>
                    `<option value="${esc(t.name)}" ${simHome === t.name ? "selected" : ""}>#${t.rank} ${esc(t.shortName)} (${t.pts}đ)</option>`
                )
                .join("")}
            </select>
          </div>

          <div class="ai-field">
            <label for="sim-away">Đội khách (Sân khách)</label>
            <select id="sim-away" class="ai-select" onchange="window.WH_APP.setSimAway(this.value)">
              ${simTeams
                .map(
                  (t) =>
                    `<option value="${esc(t.name)}" ${simAway === t.name ? "selected" : ""}>#${t.rank} ${esc(t.shortName)} (${t.pts}đ)</option>`
                )
                .join("")}
            </select>
          </div>

          <button type="button" class="btn-primary" style="min-height:40px" onclick="window.WH_APP.swapSimTeams()">
            ${icon("swap", 15)}
            <span>Đổi sân</span>
          </button>
        </div>

        ${simPrediction ? renderAiPredictionCard(simPrediction, { leagueName: LEAGUE_MAP[simLeague]?.name, leagueFlag: LEAGUE_MAP[simLeague]?.flag }) : ""}
      </section>
    `;

    let list = upcomingPredictions || [];
    if (leagueFilter && leagueFilter !== "all") {
      list = list.filter((x) => x.match.leagueKey === leagueFilter);
    }
    const q = (searchQuery || "").trim().toLowerCase();
    if (q) {
      list = list.filter(
        (x) =>
          x.match.home.name.toLowerCase().includes(q) ||
          x.match.away.name.toLowerCase().includes(q) ||
          x.match.home.shortName.toLowerCase().includes(q) ||
          x.match.away.shortName.toLowerCase().includes(q)
      );
    }

    const upcomingSection = `
      <div>
        <div class="section-header">
          <div class="section-title-group">
            <span class="section-dot"></span>
            <h2 class="section-title">Dự đoán Vịt Misu Các Trận Sắp Diễn Ra</h2>
            <span class="count-badge">${list.length} trận</span>
          </div>
          <span class="section-hint">Sắp xếp theo giải ưu tiên &amp; độ tin cậy mô hình</span>
        </div>

        ${
          list.length > 0
            ? `<div class="ai-cards-grid">
                 ${list
                   .map(({ match, pred }) =>
                     renderAiPredictionCard(pred, {
                       matchId: match.id,
                       leagueName: match.leagueName,
                       leagueFlag: match.leagueFlag,
                       dateIso: match.dateIso,
                       homeLogo: match.home.logo,
                       awayLogo: match.away.logo,
                     })
                   )
                   .join("")}
               </div>`
            : `<div class="state-card">
                 <div class="state-icon-circle">${icon("sparkles", 22)}</div>
                 <h3 class="state-title">Chưa có trận sắp đá cho bộ lọc này trong 3 ngày tới</h3>
                 <p class="state-desc">Bạn vẫn có thể dùng công cụ <strong>Giả lập Vịt Misu</strong> ở ngay phía trên để dự đoán bất kỳ cặp đấu nào trong mùa giải.</p>
               </div>`
        }
      </div>
    `;

    return simulatorHtml + upcomingSection;
  }

  // =========================================================================
  // 3. STANDINGS VIEW (Editorial Left-Edge Zone Strip)
  // =========================================================================
  function renderStandingsView(standingsData, leagueMeta, searchQuery) {
    if (!standingsData || !standingsData.groups || standingsData.groups.length === 0) {
      return `
        <div class="state-card">
          <div class="state-icon-circle">${icon("trophy", 22)}</div>
          <h3 class="state-title">Chưa có bảng xếp hạng cho ${esc(leagueMeta.name)}</h3>
          <p class="state-desc">Giải đấu này có thể đang trong giai đoạn đấu cúp loại trực tiếp hoặc chưa khởi tranh mùa mới.</p>
        </div>
      `;
    }

    const allRows = standingsData.groups.flatMap((g) => g.rows);
    const leader = allRows[0];
    const bestAttack = [...allRows].sort((a, b) => b.gf - a.gf)[0];
    const bestDefense = [...allRows]
      .filter((r) => r.played > 0)
      .sort((a, b) => a.ga - b.ga)[0];
    const totalGames = allRows.reduce((s, r) => s + r.played, 0) / 2;
    const totalGoals = allRows.reduce((s, r) => s + r.gf, 0);
    const avgGoals = totalGames > 0 ? (totalGoals / totalGames).toFixed(2) : "—";

    const kpiHtml = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Đội dẫn đầu</div>
          <div class="kpi-value" style="font-size:1.12rem">${esc(leader?.shortName || "—")}</div>
          <div class="kpi-sub num">${leader ? `${leader.pts} điểm · ${leader.played} trận` : ""}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Hàng công mạnh nhất</div>
          <div class="kpi-value" style="font-size:1.12rem">${esc(bestAttack?.shortName || "—")}</div>
          <div class="kpi-sub num">${bestAttack ? `${bestAttack.gf} bàn thắng` : ""}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Hàng thủ chắc nhất</div>
          <div class="kpi-value" style="font-size:1.12rem">${esc(bestDefense?.shortName || "—")}</div>
          <div class="kpi-sub num">${bestDefense ? `Chỉ thủng ${bestDefense.ga} bàn` : ""}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Bàn thắng TB / Trận</div>
          <div class="kpi-value num">${avgGoals}</div>
          <div class="kpi-sub num">${Math.round(totalGames)} trận · ${totalGoals} bàn</div>
        </div>
      </div>
    `;

    const q = (searchQuery || "").trim().toLowerCase();

    const groupsHtml = standingsData.groups
      .map((group) => {
        const filteredRows = q
          ? group.rows.filter(
              (r) =>
                r.name.toLowerCase().includes(q) ||
                r.shortName.toLowerCase().includes(q) ||
                (q === "mu" && isManUnited(r.name))
            )
          : group.rows;

        const bodyRows = filteredRows
          .map((r) => {
            const gdStr = r.gd > 0 ? `+${r.gd}` : `${r.gd}`;
            const gdClass = r.gd > 0 ? "pos-val" : r.gd < 0 ? "neg-val" : "";
            const muRow = isManUnited(r.name);
            return `
              <tr class="${muRow ? "mu-table-row" : ""}">
                <td class="num">
                  <span class="rank-wrap" title="${esc(r.zoneLabel || "")}">
                    ${r.zoneColor ? `<span class="rank-zone-bar" style="background:${r.zoneColor}" aria-hidden="true"></span>` : ""}
                    <span>${r.rank}</span>
                  </span>
                </td>
                <td class="left">
                  <div class="team-cell">
                    ${teamLogoHtml(r.logo, r.shortName)}
                    <span class="team-cell-name ${muRow ? "mu-text" : ""}" title="${esc(r.name)}">${esc(r.shortName)}</span>
                  </div>
                </td>
                <td class="num">${r.played}</td>
                <td class="num">${r.win}</td>
                <td class="num">${r.draw}</td>
                <td class="num">${r.lose}</td>
                <td class="num">${r.gf}</td>
                <td class="num">${r.ga}</td>
                <td class="num ${gdClass}">${gdStr}</td>
                <td class="num pts-col">${r.pts}</td>
                <td class="num" style="color:var(--ink-muted)">${r.ppg}</td>
                <td>${formDotsHtml(r.form)}</td>
              </tr>
            `;
          })
          .join("");

        return `
          <div class="table-card">
            <div class="table-head-bar">
              <div>
                <h2 class="table-title">
                  <span aria-hidden="true">${leagueMeta.flag}</span>
                  <span>${esc(standingsData.groups.length > 1 ? `${leagueMeta.name} — ${group.name}` : `Bảng Xếp Hạng ${leagueMeta.name}`)}</span>
                  <span class="brand-tag">${esc(standingsData.seasonLabel)}</span>
                </h2>
                <p class="table-sub">Nguồn: ${esc(standingsData.source)}</p>
              </div>
              <button type="button" class="btn-secondary" onclick="window.WH_APP.jumpToLeagueStats('${esc(leagueMeta.key)}')">
                ${icon("chart", 14)}
                <span>Phân tích chuyên sâu</span>
                ${icon("arrowRight", 13)}
              </button>
            </div>
            <div class="table-scroll">
              <table class="data-table sticky-team-table">
                <thead>
                  <tr>
                    <th style="width:44px">#</th>
                    <th class="left">CLB</th>
                    <th title="Số trận đã đá">Trận</th>
                    <th title="Thắng">T</th>
                    <th title="Hòa">H</th>
                    <th title="Thua">B</th>
                    <th title="Bàn thắng">BT</th>
                    <th title="Bàn thua">BB</th>
                    <th title="Hiệu số">HS</th>
                    <th title="Điểm số">Điểm</th>
                    <th title="Điểm trung bình mỗi trận">Đ/Trận</th>
                    <th>Phong độ</th>
                  </tr>
                </thead>
                <tbody>
                  ${bodyRows || `<tr><td colspan="12" style="padding:24px;color:var(--ink-muted)">Không tìm thấy CLB phù hợp</td></tr>`}
                </tbody>
              </table>
            </div>
            ${
              leagueMeta.zones && leagueMeta.zones.length > 0
                ? `<div class="legend-bar">
                    <div class="legend-items">
                      ${leagueMeta.zones
                        .map(
                          (z) =>
                            `<span class="legend-item"><span class="legend-swatch" style="background:${z.color}"></span>${esc(z.label)}</span>`
                        )
                        .join("")}
                    </div>
                    <span>T: Thắng · H: Hòa · B: Bại · HS: Hiệu số</span>
                  </div>`
                : ""
            }
          </div>
        `;
      })
      .join("");

    return kpiHtml + groupsHtml;
  }

  // =========================================================================
  // 4. FULL LEAGUE ANALYTICS VIEW (SVG Sort Chevrons + aria-sort)
  // =========================================================================
  function renderAnalyticsView({
    leagueMeta,
    analytics,
    leaders,
    subTab,
    sortField,
    sortDir,
    searchQuery,
  }) {
    if (!analytics) {
      return `
        <div class="state-card">
          <div class="state-icon-circle">${icon("chart", 22)}</div>
          <h3 class="state-title">Không thể tải dữ liệu thống kê cho ${esc(leagueMeta.name)}</h3>
          <p class="state-desc">Vui lòng bấm <strong>Làm mới</strong> hoặc thử lại sau ít giây.</p>
        </div>
      `;
    }

    const s = analytics.summary;
    const kpiHtml = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Số trận đã đấu</div>
          <div class="kpi-value num">${s.played}</div>
          <div class="kpi-sub">Tổng ${s.totalGoals} bàn thắng</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Bàn thắng / Trận</div>
          <div class="kpi-value num">${s.goalsPerMatch}</div>
          <div class="kpi-sub">${s.xgPerMatch ? `xG TB: ${s.xgPerMatch}/trận` : "Hiệu suất toàn giải"}</div>
        </div>
        ${
          s.over25Pct !== null
            ? `<div class="kpi-card">
                <div class="kpi-label">Tỷ lệ Tài 2.5</div>
                <div class="kpi-value num">${s.over25Pct}%</div>
                <div class="kpi-sub">Trận có ≥ 3 bàn thắng</div>
              </div>`
            : ""
        }
        ${
          s.bttsPct !== null
            ? `<div class="kpi-card">
                <div class="kpi-label">Hai đội ghi bàn (BTTS)</div>
                <div class="kpi-value num">${s.bttsPct}%</div>
                <div class="kpi-sub">Cả 2 đội đều lập công</div>
              </div>`
            : ""
        }
        ${
          s.cornersPerMatch !== null
            ? `<div class="kpi-card">
                <div class="kpi-label">Phạt góc / Trận</div>
                <div class="kpi-value num">${s.cornersPerMatch}</div>
                <div class="kpi-sub">Thẻ phạt TB: ${s.cardsPerMatch}/trận</div>
              </div>`
            : ""
        }
      </div>
    `;

    const distHtml =
      s.homeWinPct !== null
        ? `
      <div class="dist-bar-wrap">
        <div class="dist-bar-head">
          <span class="dist-legend-item"><span class="dist-swatch home"></span>${icon("home", 13)} Chủ nhà thắng: <strong class="num">${s.homeWinPct}%</strong></span>
          <span class="dist-legend-item"><span class="dist-swatch draw"></span>Hòa: <strong class="num">${s.drawPct}%</strong></span>
          <span class="dist-legend-item"><span class="dist-swatch away"></span>${icon("plane", 13)} Đội khách thắng: <strong class="num">${s.awayWinPct}%</strong></span>
        </div>
        <div class="dist-bar" role="img" aria-label="Phân bổ kết quả: Chủ thắng ${s.homeWinPct}%, Hòa ${s.drawPct}%, Khách thắng ${s.awayWinPct}%">
          <div class="dist-seg home" style="width:${s.homeWinPct}%"></div>
          <div class="dist-seg draw" style="width:${s.drawPct}%"></div>
          <div class="dist-seg away" style="width:${s.awayWinPct}%"></div>
        </div>
      </div>
    `
        : "";

    const subTabsHtml = `
      <div class="toolbar-row">
        <div class="segmented" role="tablist" aria-label="Danh mục thống kê giải đấu">
          <button type="button" role="tab" aria-selected="${subTab === "teams"}" class="seg-btn ${subTab === "teams" ? "active" : ""}" onclick="window.WH_APP.setAnalyticsSubTab('teams')">
            ${icon("chart", 14)}
            <span>Đội bóng ${analytics.hasXg ? "& xG" : ""}</span>
          </button>
          ${
            analytics.teams.some((t) => t.home)
              ? `<button type="button" role="tab" aria-selected="${subTab === "splits"}" class="seg-btn ${subTab === "splits" ? "active" : ""}" onclick="window.WH_APP.setAnalyticsSubTab('splits')">
                  ${icon("home", 14)}
                  <span>Sân nhà / Khách</span>
                </button>`
              : ""
          }
          ${
            analytics.matches.length > 0
              ? `<button type="button" role="tab" aria-selected="${subTab === "history"}" class="seg-btn ${subTab === "history" ? "active" : ""}" onclick="window.WH_APP.setAnalyticsSubTab('history')">
                  ${icon("history", 14)}
                  <span>Lịch sử &amp; Kèo (${analytics.matches.length})</span>
                </button>`
              : ""
          }
          ${
            leagueMeta.hasLeaders
              ? `<button type="button" role="tab" aria-selected="${subTab === "leaders"}" class="seg-btn ${subTab === "leaders" ? "active" : ""}" onclick="window.WH_APP.setAnalyticsSubTab('leaders')">
                  ${icon("award", 14)}
                  <span>Vua phá lưới &amp; Kiến tạo</span>
                </button>`
              : ""
          }
        </div>
        <span style="font-size:0.76rem;color:var(--ink-muted)">Nguồn: <strong>${esc(analytics.source)}</strong></span>
      </div>
    `;

    let bodyHtml = "";
    const q = (searchQuery || "").trim().toLowerCase();

    if (subTab === "teams") {
      let teams = [...analytics.teams];
      if (q) {
        teams = teams.filter(
          (t) =>
            t.team.toLowerCase().includes(q) ||
            t.shortName.toLowerCase().includes(q) ||
            (q === "mu" && isManUnited(t.team))
        );
      }
      teams.sort((a, b) => {
        const av = a[sortField] ?? 0;
        const bv = b[sortField] ?? 0;
        if (typeof av === "string") {
          return sortDir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
        }
        return sortDir === "asc" ? av - bv : bv - av;
      });

      const thSort = (field, label, title = "") => {
        const isSorted = sortField === field;
        const ariaSort = isSorted ? (sortDir === "desc" ? "descending" : "ascending") : "none";
        const sortIcon = isSorted
          ? icon(sortDir === "desc" ? "chevronDown" : "chevronUp", 12)
          : icon("chevronsUpDown", 11);
        return `<th class="sortable ${isSorted ? "sorted" : ""}" aria-sort="${ariaSort}" title="${esc(title)}" onclick="window.WH_APP.sortAnalytics('${field}')"><span class="sort-th-inner"><span>${label}</span>${sortIcon}</span></th>`;
      };

      if (analytics.hasAdvancedStats) {
        bodyHtml = `
          <div class="table-card">
            <div class="table-head-bar">
              <div>
                <h3 class="table-title"><span aria-hidden="true">${leagueMeta.flag}</span><span>Phân Tích Toàn Diện CLB — ${esc(leagueMeta.name)}</span></h3>
                <p class="table-sub">Bấm vào tiêu đề cột bất kỳ để sắp xếp · Dữ liệu Expected Goals (xG), Sút, Phạt góc, Tài Xỉu &amp; Thẻ phạt</p>
              </div>
            </div>
            <div class="table-scroll">
              <table class="data-table sticky-team-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th class="left">CLB</th>
                    ${thSort("mp", "Trận")}
                    ${thSort("pts", "Điểm")}
                    ${thSort("gf", "BT", "Bàn thắng")}
                    ${thSort("ga", "BB", "Bàn thua")}
                    ${analytics.hasXg ? thSort("xg", "xG", "Bàn thắng kỳ vọng (Expected Goals)") : ""}
                    ${analytics.hasXg ? thSort("xga", "xGA", "Bàn thua kỳ vọng") : ""}
                    ${analytics.hasXg ? thSort("xgd", "xGD", "Hiệu số xG") : ""}
                    ${analytics.hasXg ? thSort("xgDiff", "BT−xG", "Hiệu suất dứt điểm so với kỳ vọng") : ""}
                    ${analytics.hasUnderstat ? thSort("xpts", "xPTS", "Điểm kỳ vọng từ Understat") : ""}
                    ${analytics.hasUnderstat ? thSort("ppda", "PPDA", "Cường độ pressing (Understat)") : ""}
                    ${analytics.hasElo ? thSort("elo", "Elo", "Điểm sức mạnh ClubElo") : ""}
                    ${thSort("shotsPg", "Sút/T", "Cú sút trung bình mỗi trận")}
                    ${thSort("sotPct", "Trúng%", "Tỷ lệ sút trúng đích")}
                    ${thSort("cornersPg", "Góc/T", "Phạt góc trung bình mỗi trận")}
                    ${thSort("over25Pct", "Tài 2.5", "Tỷ lệ trận ≥ 3 bàn")}
                    ${thSort("bttsPct", "BTTS", "Tỷ lệ cả 2 đội ghi bàn")}
                    ${thSort("csPct", "Sạch lưới", "Tỷ lệ giữ sạch lưới")}
                    ${thSort("yellows", "Thẻ V/Đ", "Thẻ vàng / Thẻ đỏ")}
                  </tr>
                </thead>
                <tbody>
                  ${teams
                    .map((t, idx) => {
                      const xgdClass = t.xgd > 0 ? "pos-val" : t.xgd < 0 ? "neg-val" : "";
                      const diffClass = t.xgDiff > 0 ? "pos-val" : t.xgDiff < 0 ? "neg-val" : "";
                      return `
                        <tr>
                          <td class="num" style="color:var(--ink-muted)">${idx + 1}</td>
                          <td class="left"><span class="team-cell-name">${esc(t.shortName)}</span></td>
                          <td class="num">${t.mp}</td>
                          <td class="num pts-col">${t.pts}</td>
                          <td class="num">${t.gf}</td>
                          <td class="num">${t.ga}</td>
                          ${analytics.hasXg ? `<td class="num" style="font-weight:700">${t.xg.toFixed(2)}</td>` : ""}
                          ${analytics.hasXg ? `<td class="num">${t.xga.toFixed(2)}</td>` : ""}
                          ${analytics.hasXg ? `<td class="num ${xgdClass}">${t.xgd > 0 ? "+" : ""}${t.xgd.toFixed(2)}</td>` : ""}
                          ${analytics.hasXg ? `<td class="num ${diffClass}">${t.xgDiff > 0 ? "+" : ""}${t.xgDiff.toFixed(2)}</td>` : ""}
                          ${analytics.hasUnderstat ? `<td class="num">${t.xpts ?? "—"}</td>` : ""}
                          ${analytics.hasUnderstat ? `<td class="num">${t.ppda ?? "—"}</td>` : ""}
                          ${analytics.hasElo ? `<td class="num" style="font-weight:700;color:var(--ucl)">${t.elo ?? "—"}</td>` : ""}
                          <td class="num">${t.shotsPg}</td>
                          <td class="num">${t.sotPct}%</td>
                          <td class="num">${t.cornersPg}</td>
                          <td class="num">${t.over25Pct}%</td>
                          <td class="num">${t.bttsPct}%</td>
                          <td class="num">${t.csPct}%</td>
                          <td class="num">${t.yellows} / <span style="color:var(--loss);font-weight:700">${t.reds}</span></td>
                        </tr>
                      `;
                    })
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>
        `;
      } else {
        const hasMatchDerived = teams.some((t) => t.over25Pct !== undefined);
        bodyHtml = `
          <div class="table-card">
            <div class="table-head-bar">
              <div>
                <h3 class="table-title"><span aria-hidden="true">${leagueMeta.flag}</span><span>Hiệu Suất Đội Bóng — ${esc(leagueMeta.name)}</span></h3>
                <p class="table-sub">Bấm vào tiêu đề cột để sắp xếp theo hiệu suất tấn công, phòng ngự &amp; phong độ</p>
              </div>
            </div>
            <div class="table-scroll">
              <table class="data-table sticky-team-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th class="left">CLB</th>
                    ${thSort("mp", "Trận")}
                    ${thSort("pts", "Điểm")}
                    ${thSort("ppg", "Đ/Trận")}
                    ${thSort("gf", "BT")}
                    ${thSort("ga", "BB")}
                    ${thSort("gd", "HS")}
                    ${thSort("gfPg", "BT/Trận")}
                    ${thSort("gaPg", "BB/Trận")}
                    ${hasMatchDerived ? thSort("over25Pct", "Tài 2.5") : ""}
                    ${hasMatchDerived ? thSort("bttsPct", "BTTS") : ""}
                    ${hasMatchDerived ? thSort("csPct", "Sạch lưới") : ""}
                    <th>Phong độ</th>
                  </tr>
                </thead>
                <tbody>
                  ${teams
                    .map(
                      (t, idx) => `
                    <tr>
                      <td class="num" style="color:var(--ink-muted)">${idx + 1}</td>
                      <td class="left"><span class="team-cell-name">${esc(t.shortName)}</span></td>
                      <td class="num">${t.mp}</td>
                      <td class="num pts-col">${t.pts}</td>
                      <td class="num">${t.ppg}</td>
                      <td class="num">${t.gf}</td>
                      <td class="num">${t.ga}</td>
                      <td class="num ${t.gd > 0 ? "pos-val" : t.gd < 0 ? "neg-val" : ""}">${t.gd > 0 ? "+" : ""}${t.gd}</td>
                      <td class="num">${t.gfPg}</td>
                      <td class="num">${t.gaPg}</td>
                      ${hasMatchDerived ? `<td class="num">${t.over25Pct}%</td>` : ""}
                      ${hasMatchDerived ? `<td class="num">${t.bttsPct}%</td>` : ""}
                      ${hasMatchDerived ? `<td class="num">${t.csPct}%</td>` : ""}
                      <td>${formDotsHtml(t.recentForm)}</td>
                    </tr>
                  `
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>
        `;
      }
    } else if (subTab === "splits") {
      const teams = [...analytics.teams].filter((t) =>
        !q
          ? true
          : t.team.toLowerCase().includes(q) || t.shortName.toLowerCase().includes(q)
      );
      bodyHtml = `
        <div class="table-card">
          <div class="table-head-bar">
            <div>
              <h3 class="table-title">${icon("home", 16)}<span>Thành Tích Sân Nhà vs Sân Khách — ${esc(leagueMeta.name)}</span></h3>
              <p class="table-sub">Phân tách phong độ sân nhà và sân khách của từng CLB trong mùa giải</p>
            </div>
          </div>
          <div class="table-scroll">
            <table class="data-table sticky-team-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th class="left">CLB</th>
                  <th>Sân nhà (Trận)</th>
                  <th>T-H-B (Nhà)</th>
                  <th>BT:BB (Nhà)</th>
                  <th>Điểm (Nhà)</th>
                  <th>Sân khách (Trận)</th>
                  <th>T-H-B (Khách)</th>
                  <th>BT:BB (Khách)</th>
                  <th>Điểm (Khách)</th>
                </tr>
              </thead>
              <tbody>
                ${teams
                  .map(
                    (t, idx) => `
                  <tr>
                    <td class="num" style="color:var(--ink-muted)">${idx + 1}</td>
                    <td class="left"><span class="team-cell-name">${esc(t.shortName)}</span></td>
                    <td class="num">${t.home.mp}</td>
                    <td class="num">${t.home.w}-${t.home.d}-${t.home.l}</td>
                    <td class="num">${t.home.gf}:${t.home.ga}</td>
                    <td class="num pts-col">${t.home.pts}</td>
                    <td class="num">${t.away.mp}</td>
                    <td class="num">${t.away.w}-${t.away.d}-${t.away.l}</td>
                    <td class="num">${t.away.gf}:${t.away.ga}</td>
                    <td class="num" style="font-weight:800;color:var(--ucl)">${t.away.pts}</td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (subTab === "history") {
      let list = analytics.matches;
      if (q) {
        list = list.filter(
          (m) =>
            m.homeTeam.toLowerCase().includes(q) ||
            m.awayTeam.toLowerCase().includes(q) ||
            getShortClubName(m.homeTeam).toLowerCase().includes(q) ||
            getShortClubName(m.awayTeam).toLowerCase().includes(q)
        );
      }
      const shown = list.slice(0, 60);
      bodyHtml = `
        <div class="table-card">
          <div class="table-head-bar">
            <div>
              <h3 class="table-title">${icon("history", 16)}<span>Lịch Sử Trận Đấu &amp; Kèo Thống Kê — ${esc(leagueMeta.name)}</span></h3>
              <p class="table-sub">Hiển thị ${shown.length} / ${list.length} trận gần nhất (từ Football-Data.co.uk / SoccerData)</p>
            </div>
          </div>
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Ngày</th>
                  <th class="left">Trận đấu</th>
                  <th>Tỷ số (HT)</th>
                  ${analytics.hasXg ? "<th>xG</th>" : ""}
                  ${analytics.hasAdvancedStats ? "<th>Sút (Trúng)</th><th>Góc</th><th>Thẻ</th><th>1X2 (B365)</th><th>T/X 2.5</th><th>Chấp</th>" : "<th>Vòng</th>"}
                </tr>
              </thead>
              <tbody>
                ${shown
                  .map((m) => {
                    const ht = m.hthg !== null ? ` (${m.hthg}-${m.htag})` : "";
                    return `
                    <tr>
                      <td class="num" style="color:var(--ink-muted)">${esc(m.date)}</td>
                      <td class="left">
                        <strong style="color:var(--ink-primary)">${esc(getShortClubName(m.homeTeam))}</strong>
                        <span style="color:var(--ink-faint)"> vs </span>
                        <strong style="color:var(--ink-primary)">${esc(getShortClubName(m.awayTeam))}</strong>
                      </td>
                      <td class="num" style="font-weight:800;color:var(--accent-strong)">${m.fthg} - ${m.ftag}<span style="font-weight:500;color:var(--ink-faint);font-size:0.74rem">${ht}</span></td>
                      ${analytics.hasXg ? `<td class="num">${m.hxg.toFixed(2)} - ${m.axg.toFixed(2)}</td>` : ""}
                      ${
                        analytics.hasAdvancedStats
                          ? `<td class="num">${m.hs}(${m.hst}) - ${m.as}(${m.ast})</td>
                             <td class="num">${m.hc} - ${m.ac}</td>
                             <td class="num">${m.hy + m.hr} - ${m.ay + m.ar}</td>
                             <td class="mono" style="font-size:0.76rem">${esc(m.b365h || "-")} / ${esc(m.b365d || "-")} / ${esc(m.b365a || "-")}</td>
                             <td class="mono" style="font-size:0.76rem">${esc(m.b365o25 || "-")} / ${esc(m.b365u25 || "-")}</td>
                             <td class="mono" style="font-size:0.76rem">${esc(m.ahh || "-")}</td>`
                          : `<td class="num">${esc(m.round || "—")}</td>`
                      }
                    </tr>
                  `;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (subTab === "leaders") {
      if (!leaders) {
        bodyHtml = renderSkeleton(
          "overview",
          "Đang tải danh sách Vua phá lưới & Kiến tạo...",
          "Đồng bộ từ ESPN Core API (soccerdata)"
        );
      } else {
        const cards = [
          { key: "goalsLeaders", iconName: "ball", title: "Vua Phá Lưới (Bàn thắng)" },
          { key: "assistsLeaders", iconName: "target", title: "Vua Kiến Tạo (Assists)" },
          { key: "shotsOnTarget", iconName: "flame", title: "Sút Trúng Đích Nhiều Nhất" },
          { key: "yellowCards", iconName: "alert", title: "Nhận Nhiều Thẻ Vàng Nhất" },
        ];
        bodyHtml = `
          <div class="leaders-grid">
            ${cards
              .map((c) => {
                const items = leaders[c.key] || [];
                if (items.length === 0) return "";
                return `
                  <div class="table-card">
                    <div class="table-head-bar">
                      <h3 class="table-title" style="font-size:0.94rem">${icon(c.iconName, 16)}<span>${c.title}</span></h3>
                    </div>
                    <div>
                      ${items
                        .map(
                          (p) => `
                        <div class="leader-row">
                          <div class="leader-left">
                            <span class="leader-rank ${p.rank === 1 ? "top1" : ""}">${p.rank}</span>
                            <div style="min-width:0">
                              <div class="leader-name">${esc(p.player)}</div>
                              <div class="leader-club">
                                ${p.teamLogo ? `<img src="${esc(p.teamLogo)}" alt="${esc(p.team)}" onerror="this.style.display='none'" />` : ""}
                                <span>${esc(p.team)}</span>
                                <span style="color:var(--ink-faint)">· ${esc(p.summary)}</span>
                              </div>
                            </div>
                          </div>
                          <span class="leader-val">${p.value}</span>
                        </div>
                      `
                        )
                        .join("")}
                    </div>
                  </div>
                `;
              })
              .join("")}
          </div>
        `;
      }
    }

    return kpiHtml + distHtml + subTabsHtml + bodyHtml;
  }

  // =========================================================================
  // 5. MULTI-LEAGUE OVERVIEW HUB
  // =========================================================================
  function renderOverviewHub(items) {
    if (!items || items.length === 0) {
      return renderSkeleton("overview", "Đang tổng hợp dữ liệu đa giải đấu...");
    }

    const cardsHtml = `
      <div class="overview-grid">
        ${items
          .map(({ meta, analytics, topTeam, secondTeam }) => {
            const s = analytics?.summary || {};
            return `
              <article class="league-summary-card">
                <div class="lsc-head">
                  <div class="league-title-wrap">
                    ${
                      meta.logo
                        ? `<img class="league-crest" src="${esc(meta.logo)}" alt="${esc(meta.name)}" onerror="this.style.display='none'" />`
                        : `<span class="league-flag" aria-hidden="true">${meta.flag}</span>`
                    }
                    <div style="min-width:0">
                      <div class="league-name">${esc(meta.name)}</div>
                      <div style="font-size:0.74rem;color:var(--ink-muted)">${esc(meta.country)}${meta.featured ? " · Giải ưu tiên" : ""}</div>
                    </div>
                  </div>
                  ${meta.featured ? `<span class="brand-tag">Ưu tiên</span>` : ""}
                </div>

                ${
                  topTeam
                    ? `<div class="lsc-leader">
                        <div class="team-cell" style="min-width:0">
                          <span class="mono" style="font-weight:800;color:var(--accent)">#1</span>
                          ${teamLogoHtml(topTeam.logo, topTeam.shortName)}
                          <div style="min-width:0">
                            <div class="team-cell-name" style="font-size:0.86rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(topTeam.shortName)}</div>
                            ${secondTeam ? `<div style="font-size:0.72rem;color:var(--ink-muted)">#2 ${esc(secondTeam.shortName)} (${secondTeam.pts}đ)</div>` : ""}
                          </div>
                        </div>
                        <div class="mono" style="font-weight:800;font-size:1.04rem;color:var(--accent-strong)">${topTeam.pts}đ</div>
                      </div>`
                    : ""
                }

                <div class="lsc-metrics">
                  <div class="lsc-metric">
                    <div class="lsc-metric-val">${s.goalsPerMatch ?? "—"}</div>
                    <div class="lsc-metric-lbl">Bàn / Trận</div>
                  </div>
                  <div class="lsc-metric">
                    <div class="lsc-metric-val">${s.over25Pct !== null && s.over25Pct !== undefined ? `${s.over25Pct}%` : "—"}</div>
                    <div class="lsc-metric-lbl">Tài 2.5</div>
                  </div>
                  <div class="lsc-metric">
                    <div class="lsc-metric-val">${s.bttsPct !== null && s.bttsPct !== undefined ? `${s.bttsPct}%` : "—"}</div>
                    <div class="lsc-metric-lbl">BTTS</div>
                  </div>
                </div>

                <div class="lsc-actions">
                  <button type="button" class="btn-secondary" onclick="window.WH_APP.jumpToStandings('${esc(meta.key)}')">${icon("trophy", 14)}<span>BXH</span></button>
                  <button type="button" class="btn-primary" onclick="window.WH_APP.jumpToLeagueStats('${esc(meta.key)}')">${icon("chart", 14)}<span>Thống kê</span></button>
                </div>
              </article>
            `;
          })
          .join("")}
      </div>
    `;

    const withGoals = items
      .filter((x) => x.analytics?.summary?.goalsPerMatch > 0)
      .sort((a, b) => b.analytics.summary.goalsPerMatch - a.analytics.summary.goalsPerMatch);
    const maxGoals = Math.max(...withGoals.map((x) => x.analytics.summary.goalsPerMatch), 3.5);

    const compareCard = `
      <div class="table-card">
        <div class="table-head-bar">
          <div>
            <h3 class="table-title">${icon("scale", 17)}<span>So Sánh Hiệu Suất Ghi Bàn &amp; Tỷ Lệ Tài 2.5 Giữa Các Giải</span></h3>
            <p class="table-sub">Tổng hợp trực tiếp từ dữ liệu mùa 2026/27 (Ngoại Hạng Anh, Cúp C1, La Liga, Serie A, V.League 1, Bundesliga, Ligue 1)</p>
          </div>
        </div>
        <div class="bar-compare-list">
          ${withGoals
            .map(({ meta, analytics }) => {
              const g = analytics.summary.goalsPerMatch;
              const pct = Math.min(100, Math.round((g / maxGoals) * 100));
              return `
                <div class="bar-compare-row">
                  <div style="font-weight:700;color:var(--ink-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
                    <span aria-hidden="true">${meta.flag}</span> ${esc(meta.name)}
                  </div>
                  <div class="bar-track">
                    <div class="bar-fill" style="width:${pct}%"></div>
                  </div>
                  <div class="mono" style="text-align:right;font-weight:800;color:var(--accent-strong)">
                    ${g} <span style="font-size:0.7rem;font-weight:500;color:var(--ink-muted)">bàn</span>
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      </div>
    `;

    const sources = window.WH_CONFIG.SOCCERDATA_SOURCES || [];
    const health = window.SoccerData?.SOURCE_HEALTH || {};
    const sourcesCard = `
      <div class="table-card">
        <div class="table-head-bar">
          <div>
            <h3 class="table-title">${icon("plug", 17)}<span>Hệ Sinh Thái 8 Nguồn API chuẩn probberechts/soccerdata</span></h3>
            <p class="table-sub">Đã loại bỏ hoàn toàn các API cũ — toàn bộ dữ liệu đi qua các adapter chính thức của soccerdata</p>
          </div>
        </div>
        <div class="sources-grid">
          ${sources
            .map((src) => {
              const st = health[src.key];
              const badge =
                st === "ok"
                  ? `<span class="conf-badge high">Hoạt động</span>`
                  : st === "error"
                    ? `<span class="conf-badge medium">Bảo trì / Giới hạn</span>`
                    : `<span class="conf-badge low">Sẵn sàng</span>`;
              return `
                <div class="source-item-card">
                  <div class="source-item-head">
                    <strong class="source-item-name">${esc(src.name)}</strong>
                    ${badge}
                  </div>
                  <div class="source-item-desc">${esc(src.desc)}</div>
                </div>
              `;
            })
            .join("")}
        </div>
      </div>
    `;

    return cardsHtml + compareCard + sourcesCard;
  }

  // =========================================================================
  // 6. MATCH CENTER MODAL CONTENT (AI + ODDS + STATS + TIMELINE + LINEUPS)
  // =========================================================================
  function renderMatchModalBody(match, detail, pred, activeTab) {
    if (activeTab === "ai") {
      if (!pred) {
        return `<p style="text-align:center;color:var(--ink-muted);padding:24px 0">Đang tính toán Dự đoán Vịt Misu...</p>`;
      }
      return renderAiPredictionCard(pred, {
        leagueName: match.leagueName,
        leagueFlag: match.leagueFlag,
        dateIso: match.dateIso,
        homeLogo: match.home.logo,
        awayLogo: match.away.logo,
      });
    }

    if (activeTab === "odds") {
      const o = pred?.displayOdds;
      if (!o) {
        return `<p style="text-align:center;color:var(--ink-muted);padding:24px 0">Chưa có dữ liệu tỷ lệ kèo cho trận đấu này.</p>`;
      }
      const ahRows = (o.altAhLines || [])
        .map((line) => {
          const isMain = Math.abs(line.line - o.homeSpread) < 0.01;
          return `
            <tr style="${isMain ? "background:var(--accent-soft);font-weight:700" : ""}">
              <td class="mono">${esc(line.homeLabel)} ${isMain ? `<span class="brand-tag" style="margin-left:4px">Chính</span>` : ""}</td>
              <td class="mono" style="color:var(--accent-strong);font-weight:800">${esc(line.homeOdd)} <span style="font-weight:500;color:var(--ink-muted)">(${line.homeProb}%)</span></td>
              <td class="mono">${esc(line.awayLabel)}</td>
              <td class="mono" style="color:var(--ucl);font-weight:800">${esc(line.awayOdd)} <span style="font-weight:500;color:var(--ink-muted)">(${line.awayProb}%)</span></td>
            </tr>
          `;
        })
        .join("");

      const ouRows = (o.ouTable || [])
        .filter((r) => [1.5, 2.0, 2.25, 2.5, 2.75, 3.0, 3.5].includes(r.line))
        .map((r) => {
          const isMain = Math.abs(r.line - o.overUnder) < 0.01;
          return `
            <tr style="${isMain ? "background:var(--accent-soft);font-weight:700" : ""}">
              <td class="mono">Tài / Xỉu ${esc(r.label)} ${isMain ? `<span class="brand-tag" style="margin-left:4px">Chính</span>` : ""}</td>
              <td class="mono" style="color:var(--accent-strong);font-weight:800">${esc(r.overOdd)} <span style="font-weight:500;color:var(--ink-muted)">(${r.overProb}%)</span></td>
              <td class="mono" style="color:var(--ucl);font-weight:800">${esc(r.underOdd)} <span style="font-weight:500;color:var(--ink-muted)">(${r.underProb}%)</span></td>
            </tr>
          `;
        })
        .join("");

      return `
        <div style="display:flex;flex-direction:column;gap:14px">
          <div class="kpi-grid">
            <div class="kpi-card">
              <div class="kpi-label">Nguồn kèo</div>
              <div class="kpi-value" style="font-size:1rem">${esc(o.provider)}</div>
              <div class="kpi-sub">${o.isLiveBookmaker ? "Kèo trực tiếp nhà cái" : "Kèo tham chiếu Vịt Misu"}</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Kèo Cả Trận (Chấp)</div>
              <div class="kpi-value num">${esc(o.homeSpreadLabel)}</div>
              <div class="kpi-sub mono">Chủ ${esc(o.homeSpreadOdd)} · Khách ${esc(o.awaySpreadOdd)}</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Tài / Xỉu chính</div>
              <div class="kpi-value num">${esc(o.overUnderLabel)}</div>
              <div class="kpi-sub mono">Tài ${esc(o.overOdd)} · Xỉu ${esc(o.underOdd)}</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Kèo Chính 1X2</div>
              <div class="kpi-value num" style="font-size:1rem">${esc(o.homeMl)} / ${esc(o.drawMl)} / ${esc(o.awayMl)}</div>
              <div class="kpi-sub">Chủ / Hòa / Khách</div>
            </div>
          </div>

          <div class="table-card">
            <div class="table-head-bar">
              <h4 class="table-title" style="font-size:0.9rem">Các Mốc Kèo Cả Trận (Asian Handicap) &amp; Xác Suất Vịt Misu</h4>
            </div>
            <div class="table-scroll">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Chấp (${esc(match.home.shortName)})</th>
                    <th>Tỷ lệ Chủ (XS Vịt Misu)</th>
                    <th>Chấp (${esc(match.away.shortName)})</th>
                    <th>Tỷ lệ Khách (XS Vịt Misu)</th>
                  </tr>
                </thead>
                <tbody>${ahRows}</tbody>
              </table>
            </div>
          </div>

          <div class="table-card">
            <div class="table-head-bar">
              <h4 class="table-title" style="font-size:0.9rem">Các Mốc Tài / Xỉu (Over / Under) &amp; Xác Suất Vịt Misu</h4>
            </div>
            <div class="table-scroll">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Mốc bàn thắng</th>
                    <th>Cửa Tài (XS Vịt Misu)</th>
                    <th>Cửa Xỉu (XS Vịt Misu)</th>
                  </tr>
                </thead>
                <tbody>${ouRows}</tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    }

    if (!detail) {
      return `
        <div class="state-card" style="border:none;box-shadow:none;padding:28px">
          <div class="spinner"></div>
          <p class="state-desc">Đang tải dữ liệu Matchsheet &amp; Đội hình...</p>
        </div>
      `;
    }

    if (activeTab === "stats") {
      if (!detail.stats || detail.stats.length === 0) {
        return `<p style="text-align:center;color:var(--ink-muted);padding:24px 0;line-height:1.6">Chưa có thông số boxscore chi tiết cho trận đấu này (trận chưa bắt đầu hoặc giải chưa cung cấp boxscore). Hãy chuyển sang tab <strong>Dự đoán Vịt Misu</strong> hoặc <strong>Kèo Cả Trận &amp; Tài Xỉu</strong> để xem phân tích trước trận.</p>`;
      }
      return detail.stats
        .map((st) => {
          const total = st.homeNum + st.awayNum || 1;
          const hPct = Math.round((st.homeNum / total) * 100);
          const aPct = Math.round((st.awayNum / total) * 100);
          return `
            <div class="stat-comp-row">
              <div class="stat-comp-top">
                <span class="stat-comp-val">${esc(st.home)}</span>
                <span class="stat-comp-label">${esc(st.label)}</span>
                <span class="stat-comp-val">${esc(st.away)}</span>
              </div>
              <div class="stat-comp-bars">
                <div class="stat-bar-half home"><div class="fill-home" style="width:${hPct}%"></div></div>
                <div class="stat-bar-half"><div class="fill-away" style="width:${aPct}%"></div></div>
              </div>
            </div>
          `;
        })
        .join("");
    }

    if (activeTab === "timeline") {
      const list = detail.timeline || [];
      if (list.length === 0) {
        return `<p style="text-align:center;color:var(--ink-muted);padding:24px 0">Chưa có diễn biến sự kiện nào được ghi nhận.</p>`;
      }
      return `
        <div class="timeline-list">
          ${list
            .map((ev) => {
              const glyph = ev.scoringPlay
                ? icon("ball", 15)
                : ev.isRed
                  ? `<span class="card-glyph red" aria-hidden="true"></span>`
                  : ev.isYellow
                    ? `<span class="card-glyph yellow" aria-hidden="true"></span>`
                    : ev.isSub
                      ? icon("sub", 14)
                      : `<span style="color:var(--ink-faint)">•</span>`;
              return `
                <div class="timeline-item">
                  <span class="timeline-min">${esc(ev.clock || "-")}</span>
                  <span style="display:inline-flex;align-items:center;justify-content:center;width:18px;color:var(--accent-strong)">${glyph}</span>
                  <div style="flex:1">
                    <div style="font-weight:700;color:var(--ink-primary)">${esc(ev.text || ev.player)}</div>
                    ${ev.teamName ? `<div style="font-size:0.74rem;color:var(--ink-muted)">${esc(ev.teamName)}</div>` : ""}
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      `;
    }

    if (activeTab === "lineups") {
      const rosters = detail.rosters || [];
      if (rosters.length === 0 || rosters.every((r) => r.starters.length === 0)) {
        return `<p style="text-align:center;color:var(--ink-muted);padding:24px 0">Đội hình ra sân sẽ hiển thị khoảng 60 phút trước giờ bóng lăn.</p>`;
      }
      return `
        <div class="lineup-grid">
          ${rosters
            .map(
              (r) => `
            <div>
              <h4 class="lineup-col-title">
                <span>${esc(getShortClubName(r.teamName))}</span>
                ${r.formation ? `<span class="brand-tag">${esc(r.formation)}</span>` : ""}
              </h4>
              <div style="margin-bottom:12px">
                ${r.starters
                  .map(
                    (p) => `
                  <div class="player-item">
                    <span class="player-jersey">${esc(p.jersey || "-")}</span>
                    <span style="flex:1;font-weight:600">${esc(p.name)}</span>
                    ${p.subbedOut ? `<span title="Rời sân" style="color:var(--loss)">${icon("arrowDownRight", 13)}</span>` : ""}
                    <span class="player-pos">${esc(p.position)}</span>
                  </div>
                `
                  )
                  .join("")}
              </div>
              ${
                r.subs.length > 0
                  ? `<div style="font-size:0.72rem;font-weight:700;color:var(--ink-muted);margin:10px 0 4px;text-transform:uppercase;letter-spacing:0.04em">Dự bị</div>
                     ${r.subs
                       .map(
                         (p) => `
                       <div class="player-item" style="color:var(--ink-muted)">
                         <span class="player-jersey">${esc(p.jersey || "-")}</span>
                         <span style="flex:1">${esc(p.name)}</span>
                         ${p.subbedIn ? `<span title="Vào sân" style="color:var(--win)">${icon("arrowUpRight", 13)}</span>` : ""}
                         <span class="player-pos">${esc(p.position)}</span>
                       </div>
                     `
                       )
                       .join("")}`
                  : ""
              }
            </div>
          `
            )
            .join("")}
        </div>
      `;
    }

    return "";
  }

  return {
    esc,
    icon,
    formatVnTime,
    teamLogoHtml,
    renderSkeleton,
    renderMatchesView,
    renderAiHubView,
    renderStandingsView,
    renderAnalyticsView,
    renderOverviewHub,
    renderMatchModalBody,
  };
})();
