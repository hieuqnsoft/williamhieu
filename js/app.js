/**
 * Main Application State & Interaction Controller for WILLIAM HIEU.
 */
window.WH_APP = (() => {
  const {
    LEAGUES,
    LEAGUE_MAP,
    getSeasonLabel,
    shiftDateString,
    getVietnamDateString,
    isMorningHoursVN,
    isManUnited,
  } = window.WH_CONFIG;
  const SD = window.SoccerData;
  const PRED = window.WH_PREDICTOR;
  const R = window.WH_RENDER;

  let renderSeq = 0;

  const state = {
    view: "matches", // 'matches' | 'ai' | 'standings' | 'analytics' | 'overview'
    dateMode: "today", // 'yesterday' | 'today' | 'tomorrow' | 'custom'
    selectedDate: getVietnamDateString(0),
    activeMatchesList: [], // Combined matches currently rendered on Matches view
    activeMatchesDateKey: "",
    leagueFilter: "all", // 'all' | leagueKey
    standingsLeague: "ENG-Premier League",
    analyticsLeague: "ENG-Premier League",
    analyticsSubTab: "teams", // 'teams' | 'splits' | 'history' | 'leaders'
    sortField: "pts",
    sortDir: "desc",
    searchQuery: "",

    // AI Simulator state
    simLeague: "ENG-Premier League",
    simHome: "",
    simAway: "",
    aiUpcomingCache: null,

    // Loaded data
    matchesByDate: new Map(),
    vleagueFallback: null,
    standingsByLeague: new Map(),
    analyticsByLeague: new Map(),
    leadersByLeague: new Map(),
    predictionsByMatchId: new Map(),
    overviewItems: null,
    expandedScorerIds: new Set(),

    // Modal state & accessible focus restoration
    activeMatch: null,
    activeMatchDetail: null,
    activeMatchPred: null,
    modalTab: "ai",
    lastFocusedEl: null,
  };

  function el(id) {
    return document.getElementById(id);
  }

  function showLoading(
    title = "Đang đồng bộ dữ liệu SoccerData...",
    sub = "ESPN · MatchHistory (Football-Data.co.uk) · Understat · ClubElo · Sofascore",
    viewType = state.view
  ) {
    const c = el("app-content");
    if (!c) return;
    c.innerHTML = R.renderSkeleton(viewType, title, sub);
  }

  function updateSourceHealthBadges() {
    const h = SD.SOURCE_HEALTH;
    const setDot = (id, status) => {
      const d = el(id);
      if (!d) return;
      d.className = `source-dot ${status === "ok" ? "ok" : status === "error" ? "error" : ""}`;
    };
    setDot("src-dot-espn", h.espn);
    setDot("src-dot-mh", h.matchHistory);
    setDot("src-dot-understat", h.understat);
    setDot("src-dot-clubelo", h.clubElo);
    setDot("src-dot-sofascore", h.sofascore);
  }

  async function ensureLeagueContext(leagueKeys, force = false) {
    const unique = Array.from(new Set(leagueKeys)).filter((k) => LEAGUE_MAP[k]);
    await Promise.all(
      unique.map(async (key) => {
        if (force || !state.analyticsByLeague.has(key)) {
          const an = await SD.fetchLeagueAnalytics(key, force).catch(() => null);
          if (an) state.analyticsByLeague.set(key, an);
        }
        if (force || !state.standingsByLeague.has(key)) {
          const st = await SD.fetchStandings(key, force).catch(() => null);
          if (st) state.standingsByLeague.set(key, st);
        }
      })
    );
  }

  function computePredictionForMatch(match, overrideOdds = null) {
    const analytics = state.analyticsByLeague.get(match.leagueKey) || null;
    const standings = state.standingsByLeague.get(match.leagueKey) || null;
    const pred = PRED.predictMatch({
      homeName: match.home.name,
      awayName: match.away.name,
      homeForm: match.home.form,
      awayForm: match.away.form,
      leagueName: match.leagueName,
      analytics,
      standings,
      bookmakerOdds: overrideOdds || match.odds,
    });
    state.predictionsByMatchId.set(match.id, pred);
    return pred;
  }

  async function enrichMatchesWithPredictions(matches, force = false) {
    if (!matches || matches.length === 0) return;
    const leagueKeys = matches.map((m) => m.leagueKey);
    await ensureLeagueContext(leagueKeys, force);
    matches.forEach((m) => computePredictionForMatch(m));
  }

  function renderToolbar() {
    const dateRow = el("matches-date-controls");
    const strip = el("league-filter-strip");
    if (!strip) return;

    if (dateRow) {
      dateRow.classList.toggle("hidden", state.view !== "matches");
    }

    ["yesterday", "today", "tomorrow"].forEach((m) => {
      const btn = el(`date-btn-${m}`);
      if (btn) {
        const isActive = state.dateMode === m;
        btn.classList.toggle("active", isActive);
        btn.setAttribute("aria-selected", String(isActive));
      }
    });
    const picker = el("date-picker");
    if (picker) picker.value = state.selectedDate;

    if (state.view === "overview") {
      strip.classList.add("hidden");
      return;
    }
    strip.classList.remove("hidden");

    const featuredLeagues = LEAGUES.filter((l) => l.featured);
    const otherLeagues = LEAGUES.filter((l) => !l.featured);

    const activeKey =
      state.view === "matches" || state.view === "ai"
        ? state.leagueFilter
        : state.view === "standings"
          ? state.standingsLeague
          : state.analyticsLeague;

    const allowedOthers =
      state.view === "analytics"
        ? otherLeagues.filter((l) => l.matchHistory || l.key === "INT-Europa League")
        : otherLeagues;

    const currentMatches =
      state.view === "matches" && state.activeMatchesDateKey === state.selectedDate
        ? state.activeMatchesList
        : state.matchesByDate.get(state.selectedDate) || [];
    const countFor = (key) => {
      if (state.view !== "matches") return "";
      const cnt =
        key === "all"
          ? currentMatches.length
          : currentMatches.filter((m) => m.leagueKey === key).length;
      return `<span class="pill-count">${cnt}</span>`;
    };

    const allPill =
      state.view === "matches" || state.view === "ai"
        ? `<button type="button" class="league-pill ${activeKey === "all" ? "active" : ""}" aria-pressed="${activeKey === "all"}" onclick="window.WH_APP.selectLeague('all')">
             ${R.icon("grid", 13)}
             <span>Tất cả</span>
             ${countFor("all")}
           </button>`
        : "";

    const featuredPills = featuredLeagues
      .map(
        (l) => `
      <button type="button" class="league-pill ${activeKey === l.key ? "active" : ""}" aria-pressed="${activeKey === l.key}" onclick="window.WH_APP.selectLeague('${l.key}')">
        <span aria-hidden="true">${l.flag}</span>
        <span>${R.esc(l.shortName)}</span>
        ${countFor(l.key)}
      </button>
    `
      )
      .join("");

    const isOtherSelected = allowedOthers.some((l) => l.key === activeKey);
    const otherDropdown =
      allowedOthers.length > 0
        ? `<select class="league-select" aria-label="Chọn giải đấu khác" onchange="if(this.value) window.WH_APP.selectLeague(this.value)">
             <option value="" ${!isOtherSelected ? "selected" : ""}>+ Giải khác (${allowedOthers.length})</option>
             ${allowedOthers
               .map(
                 (l) =>
                   `<option value="${l.key}" ${activeKey === l.key ? "selected" : ""}>${l.flag} ${R.esc(l.name)}</option>`
               )
               .join("")}
           </select>`
        : "";

    strip.innerHTML = `
      <span class="strip-label">Ưu tiên</span>
      ${allPill}
      ${featuredPills}
      ${otherDropdown}
    `;
  }

  function renderNavTabs() {
    ["matches", "ai", "standings", "analytics", "overview"].forEach((v) => {
      const isActive = state.view === v;
      const btn = el(`nav-${v}`);
      if (btn) {
        btn.classList.toggle("active", isActive);
        btn.setAttribute("aria-selected", String(isActive));
      }
      const mbtn = el(`mnav-${v}`);
      if (mbtn) {
        mbtn.classList.toggle("active", isActive);
        if (isActive) mbtn.setAttribute("aria-current", "page");
        else mbtn.removeAttribute("aria-current");
      }
    });
  }

  function filterMatches(list) {
    let out = [...(list || [])];
    if (state.leagueFilter !== "all") {
      out = out.filter((m) => m.leagueKey === state.leagueFilter);
    }
    const q = state.searchQuery.trim().toLowerCase();
    if (q) {
      out = out.filter(
        (m) =>
          m.home.name.toLowerCase().includes(q) ||
          m.away.name.toLowerCase().includes(q) ||
          m.home.shortName.toLowerCase().includes(q) ||
          m.away.shortName.toLowerCase().includes(q) ||
          m.leagueName.toLowerCase().includes(q) ||
          (q === "mu" && (isManUnited(m.home.name) || isManUnited(m.away.name)))
      );
    }
    return out;
  }

  async function loadUpcomingForAiHub(force = false) {
    if (state.aiUpcomingCache && !force) return state.aiUpcomingCache;
    const dates = [
      getVietnamDateString(0),
      getVietnamDateString(1),
      getVietnamDateString(2),
      getVietnamDateString(3),
    ];
    const [dayLists, vlData] = await Promise.all([
      Promise.all(
        dates.map(async (d) => {
          let list = state.matchesByDate.get(d);
          if (!list || force) {
            list = await SD.fetchMatchesByDate(d, force);
            state.matchesByDate.set(d, list);
          }
          return list;
        })
      ),
      SD.fetchVLeagueRecentAndUpcoming(force),
    ]);

    state.vleagueFallback = vlData;

    const seen = new Set();
    const upcoming = [];
    [...dayLists.flat(), ...(vlData?.upcoming || []).slice(0, 7)].forEach((m) => {
      if (seen.has(m.id)) return;
      if (!m.isUpcoming && !m.isLive) return;
      seen.add(m.id);
      upcoming.push(m);
    });

    await enrichMatchesWithPredictions(upcoming, force);

    const paired = upcoming
      .map((match) => ({
        match,
        pred: state.predictionsByMatchId.get(match.id) || computePredictionForMatch(match),
      }))
      .sort((a, b) => {
        const pDiff = (a.match.leaguePriority || 99) - (b.match.leaguePriority || 99);
        if (pDiff !== 0) return pDiff;
        return b.pred.confidencePct - a.pred.confidencePct;
      });

    state.aiUpcomingCache = paired;
    return paired;
  }

  async function renderCurrentView(force = false) {
    const mySeq = ++renderSeq;
    renderNavTabs();
    renderToolbar();

    const container = el("app-content");
    if (!container) return;

    if (state.view === "matches") {
      const targetDate = state.selectedDate;
      let list = state.matchesByDate.get(targetDate);
      if (!list || force) {
        showLoading(
          "Đang đồng bộ lịch thi đấu & Dự đoán Vịt Misu...",
          "Ưu tiên Ngoại Hạng Anh, Cúp C1, La Liga, Serie A, V.League 1",
          "matches"
        );
        list = await SD.fetchMatchesByDate(targetDate, force);
        state.matchesByDate.set(targetDate, list);
        if (mySeq !== renderSeq) return;
      }

      // When viewing Today and Today has no upcoming/live matches left (either 0 matches or all finished),
      // automatically append Tomorrow's upcoming fixtures right below Today's results!
      let displayList = [...list];
      let fallbackInfo = null;
      const hasTodayUpcoming = list.some((m) => m.isUpcoming || m.isLive);
      if (state.dateMode === "today" && !hasTodayUpcoming) {
        const tomorrowDate = shiftDateString(targetDate, 1);
        let nextList = state.matchesByDate.get(tomorrowDate);
        if (!nextList || force) {
          nextList = await SD.fetchMatchesByDate(tomorrowDate, force);
          state.matchesByDate.set(tomorrowDate, nextList);
          if (mySeq !== renderSeq) return;
        }
        const nextUpcoming = (nextList || []).filter((m) => m.isUpcoming || m.isLive);
        if (nextUpcoming.length > 0) {
          const seenIds = new Set(displayList.map((m) => m.id));
          nextUpcoming.forEach((m) => {
            if (!seenIds.has(m.id)) {
              seenIds.add(m.id);
              displayList.push(m);
            }
          });
          fallbackInfo = {
            fromDate: targetDate,
            toDate: tomorrowDate,
            onlyEmptyToday: list.length === 0,
          };
        }
      }

      state.activeMatchesList = displayList;
      state.activeMatchesDateKey = targetDate;

      if (state.leagueFilter === "VNM-V.League 1" && (!state.vleagueFallback || force)) {
        state.vleagueFallback = await SD.fetchVLeagueRecentAndUpcoming(force);
        if (mySeq !== renderSeq) return;
      }

      const toEnrich = [...displayList];
      if (state.leagueFilter === "VNM-V.League 1" && state.vleagueFallback) {
        toEnrich.push(...state.vleagueFallback.upcoming, ...state.vleagueFallback.recent);
      }

      // Compute instant baseline predictions from live ESPN odds so matches render immediately
      toEnrich.forEach((m) => {
        if (!state.predictionsByMatchId.has(m.id)) {
          computePredictionForMatch(m);
        }
      });

      const paintMatches = () => {
        if (mySeq !== renderSeq) return;
        renderToolbar();
        updateSourceHealthBadges();
        const filtered = filterMatches(displayList);
        container.innerHTML = R.renderMatchesView({
          matches: filtered,
          predictionsMap: state.predictionsByMatchId,
          isMorning: isMorningHoursVN(),
          dateMode: state.dateMode,
          leagueFilter: state.leagueFilter,
          vleagueFallback: state.vleagueFallback,
          fallbackInfo,
        });
      };

      // Paint immediately (~0.8s) without blocking on slow optional Understat/ClubElo endpoints
      paintMatches();

      // Enrich in background with Standings + MatchHistory xG, then seamlessly refresh
      if (toEnrich.length > 0) {
        enrichMatchesWithPredictions(toEnrich, false)
          .then(() => {
            paintMatches();
          })
          .catch(() => {});
      }
      return;
    }

    if (state.view === "ai") {
      showLoading(
        "Đang chạy mô hình Dự đoán Vịt Misu cho các giải ưu tiên...",
        "Tổng hợp dữ liệu xG, BXH, sân nhà/khách và tỷ lệ nhà cái cho 4 ngày tới",
        "ai"
      );
      await ensureLeagueContext([state.simLeague], force);
      if (mySeq !== renderSeq) return;
      const upcomingPredictions = await loadUpcomingForAiHub(force);
      if (mySeq !== renderSeq) return;
      updateSourceHealthBadges();

      const simStd = state.standingsByLeague.get(state.simLeague);
      const simAn = state.analyticsByLeague.get(state.simLeague);
      const simTeams = (simStd?.groups?.[0]?.rows || []).map((r) => ({
        rank: r.rank,
        name: r.name,
        shortName: r.shortName,
        pts: r.pts,
      }));

      if (simTeams.length >= 2) {
        if (!simTeams.some((t) => t.name === state.simHome)) {
          state.simHome = simTeams[0].name;
        }
        if (!simTeams.some((t) => t.name === state.simAway) || state.simAway === state.simHome) {
          state.simAway = simTeams.find((t) => t.name !== state.simHome)?.name || simTeams[1].name;
        }
      }

      const simPrediction =
        state.simHome && state.simAway
          ? PRED.predictMatch({
              homeName: state.simHome,
              awayName: state.simAway,
              leagueName: LEAGUE_MAP[state.simLeague]?.name || "",
              analytics: simAn,
              standings: simStd,
            })
          : null;

      container.innerHTML = R.renderAiHubView({
        simLeague: state.simLeague,
        simTeams,
        simHome: state.simHome,
        simAway: state.simAway,
        simPrediction,
        upcomingPredictions,
        leagueFilter: state.leagueFilter,
        searchQuery: state.searchQuery,
      });
      return;
    }

    if (state.view === "standings") {
      const key = state.standingsLeague;
      const meta = LEAGUE_MAP[key];
      let data = state.standingsByLeague.get(key);
      if (!data || force) {
        showLoading(`Đang tải Bảng Xếp Hạng ${meta.name}...`, "Nguồn SoccerData chính thức", "standings");
        data = await SD.fetchStandings(key, force);
        if (data) state.standingsByLeague.set(key, data);
        if (mySeq !== renderSeq) return;
      }
      updateSourceHealthBadges();
      container.innerHTML = R.renderStandingsView(data, meta, state.searchQuery);
      return;
    }

    if (state.view === "analytics") {
      const key = state.analyticsLeague;
      const meta = LEAGUE_MAP[key];
      let data = state.analyticsByLeague.get(key);
      if (!data || force) {
        showLoading(
          `Đang phân tích thống kê ${meta.name}...`,
          "Tính toán xG, Sút trúng đích, Phạt góc, Tài Xỉu, BTTS & Lịch sử kèo",
          "analytics"
        );
        data = await SD.fetchLeagueAnalytics(key, force);
        if (data) state.analyticsByLeague.set(key, data);
        if (mySeq !== renderSeq) return;
      }
      updateSourceHealthBadges();

      let leaders = state.leadersByLeague.get(key) || null;
      if (state.analyticsSubTab === "leaders" && meta.hasLeaders && (!leaders || force)) {
        container.innerHTML = R.renderAnalyticsView({
          leagueMeta: meta,
          analytics: data,
          leaders: null,
          subTab: state.analyticsSubTab,
          sortField: state.sortField,
          sortDir: state.sortDir,
          searchQuery: state.searchQuery,
        });
        leaders = await SD.fetchEspnLeaders(meta, force);
        if (leaders) state.leadersByLeague.set(key, leaders);
        if (mySeq !== renderSeq) return;
      }

      container.innerHTML = R.renderAnalyticsView({
        leagueMeta: meta,
        analytics: data,
        leaders,
        subTab: state.analyticsSubTab,
        sortField: state.sortField,
        sortDir: state.sortDir,
        searchQuery: state.searchQuery,
      });
      return;
    }

    if (state.view === "overview") {
      if (!state.overviewItems || force) {
        showLoading(
          "Đang tổng hợp thống kê đa giải đấu...",
          "Ngoại Hạng Anh · Cúp C1 · La Liga · Serie A · V.League 1 · Bundesliga · Ligue 1",
          "overview"
        );
        state.overviewItems = await SD.fetchMultiLeagueOverview(force);
        if (mySeq !== renderSeq) return;
      }
      updateSourceHealthBadges();
      container.innerHTML = R.renderOverviewHub(state.overviewItems);
    }
  }

  // =========================================================================
  // USER ACTIONS
  // =========================================================================
  function switchView(view) {
    state.view = view;
    if (window.innerWidth <= 680) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    renderCurrentView(false);
  }

  function setDateMode(mode) {
    state.dateMode = mode;
    if (mode === "yesterday") state.selectedDate = getVietnamDateString(-1);
    else if (mode === "today") state.selectedDate = getVietnamDateString(0);
    else if (mode === "tomorrow") state.selectedDate = getVietnamDateString(1);
    renderCurrentView(false);
  }

  function setCustomDate(dateStr) {
    if (!dateStr) return;
    state.dateMode = "custom";
    state.selectedDate = dateStr;
    renderCurrentView(false);
  }

  function shiftSelectedDate(deltaDays) {
    const next = shiftDateString(state.selectedDate, deltaDays);
    const yest = getVietnamDateString(-1);
    const tod = getVietnamDateString(0);
    const tom = getVietnamDateString(1);
    state.selectedDate = next;
    state.dateMode = next === yest ? "yesterday" : next === tod ? "today" : next === tom ? "tomorrow" : "custom";
    renderCurrentView(false);
  }

  function selectLeague(key) {
    if (state.view === "matches" || state.view === "ai") {
      state.leagueFilter = key;
    } else if (state.view === "standings") {
      state.standingsLeague = key;
    } else if (state.view === "analytics") {
      state.analyticsLeague = key;
      state.analyticsSubTab = "teams";
      state.sortField = "pts";
      state.sortDir = "desc";
    }
    renderCurrentView(false);
  }

  function setSimLeague(key) {
    state.simLeague = key;
    state.simHome = "";
    state.simAway = "";
    renderCurrentView(false);
  }

  function setSimHome(name) {
    state.simHome = name;
    renderCurrentView(false);
  }

  function setSimAway(name) {
    state.simAway = name;
    renderCurrentView(false);
  }

  function swapSimTeams() {
    const tmp = state.simHome;
    state.simHome = state.simAway;
    state.simAway = tmp;
    renderCurrentView(false);
  }

  function setAnalyticsSubTab(sub) {
    state.analyticsSubTab = sub;
    renderCurrentView(false);
  }

  function sortAnalytics(field) {
    if (state.sortField === field) {
      state.sortDir = state.sortDir === "desc" ? "asc" : "desc";
    } else {
      state.sortField = field;
      state.sortDir = "desc";
    }
    renderCurrentView(false);
  }

  function handleSearch(val) {
    state.searchQuery = val || "";
    renderCurrentView(false);
  }

  function jumpToStandings(leagueKey) {
    state.standingsLeague = leagueKey;
    state.view = "standings";
    renderCurrentView(false);
  }

  function jumpToLeagueStats(leagueKey) {
    state.analyticsLeague = leagueKey;
    state.analyticsSubTab = "teams";
    state.sortField = "pts";
    state.sortDir = "desc";
    state.view = "analytics";
    renderCurrentView(false);
  }

  async function refreshAll() {
    const btn = el("btn-refresh");
    const icon = el("icon-refresh");
    if (btn) btn.disabled = true;
    if (icon) icon.classList.add("spin");
    try {
      SD.clearAllCache();
      state.matchesByDate.clear();
      state.standingsByLeague.clear();
      state.analyticsByLeague.clear();
      state.leadersByLeague.clear();
      state.predictionsByMatchId.clear();
      state.vleagueFallback = null;
      state.overviewItems = null;
      state.aiUpcomingCache = null;
      await renderCurrentView(true);
    } finally {
      if (icon) icon.classList.remove("spin");
      if (btn) btn.disabled = false;
    }
  }

  // =========================================================================
  // MATCH CENTER MODAL (WAI-ARIA Focus Management)
  // =========================================================================
  function findMatchById(id) {
    for (const list of state.matchesByDate.values()) {
      const m = list.find((x) => x.id === id);
      if (m) return m;
    }
    if (state.vleagueFallback) {
      const all = [...state.vleagueFallback.upcoming, ...state.vleagueFallback.recent];
      const m = all.find((x) => x.id === id);
      if (m) return m;
    }
    if (state.aiUpcomingCache) {
      const found = state.aiUpcomingCache.find((x) => x.match.id === id);
      if (found) return found.match;
    }
    return null;
  }

  async function openMatchModal(matchId, preferredTab = "ai") {
    const match = findMatchById(matchId);
    if (!match) return;
    state.lastFocusedEl = document.activeElement;
    state.activeMatch = match;
    state.activeMatchDetail = null;
    state.activeMatchPred =
      state.predictionsByMatchId.get(match.id) || computePredictionForMatch(match);
    state.modalTab = preferredTab || (match.isUpcoming ? "ai" : "stats");

    const backdrop = el("match-modal");
    if (!backdrop) return;
    backdrop.classList.remove("hidden");
    document.body.style.overflow = "hidden";

    const { full } = R.formatVnTime(match.dateIso);
    el("modal-league-label").textContent = `${match.leagueFlag ? `${match.leagueFlag} ` : ""}${match.leagueName} · ${full}`;
    el("modal-scoreboard").innerHTML = `
      <div class="team-side home">
        <span class="team-name" style="font-weight:800">${R.esc(match.home.shortName)}</span>
        ${R.teamLogoHtml(match.home.logo, match.home.shortName)}
      </div>
      <div class="score-center">
        <span class="score-pill ${match.isLive ? "live" : match.isFinished ? "finished" : "upcoming"}">
          ${match.home.score !== null ? `${match.home.score} - ${match.away.score}` : R.esc(R.formatVnTime(match.dateIso).time)}
        </span>
        <span style="font-size:0.72rem;color:var(--ink-muted)">${R.esc(match.statusShort)}</span>
      </div>
      <div class="team-side away">
        ${R.teamLogoHtml(match.away.logo, match.away.shortName)}
        <span class="team-name" style="font-weight:800">${R.esc(match.away.shortName)}</span>
      </div>
    `;

    renderModalTabs();
    el("modal-body").innerHTML = R.renderMatchModalBody(
      match,
      null,
      state.activeMatchPred,
      state.modalTab
    );

    // Move keyboard focus into dialog (WAI-ARIA APG)
    const closeBtn = el("modal-close-btn");
    if (closeBtn) closeBtn.focus();

    try {
      const detail = await SD.fetchMatchDetail(match);
      state.activeMatchDetail = detail || { stats: [], rosters: [], timeline: [], odds: match.odds };
      if (detail?.odds) {
        state.activeMatchPred = computePredictionForMatch(match, detail.odds);
      }
      if (state.activeMatch?.id === match.id) {
        el("modal-body").innerHTML = R.renderMatchModalBody(
          match,
          state.activeMatchDetail,
          state.activeMatchPred,
          state.modalTab
        );
      }
    } catch (err) {
      console.warn("Failed to load match detail:", err);
      state.activeMatchDetail = { stats: [], rosters: [], timeline: [], odds: match.odds };
      if (state.activeMatch?.id === match.id) {
        el("modal-body").innerHTML = R.renderMatchModalBody(
          match,
          state.activeMatchDetail,
          state.activeMatchPred,
          state.modalTab
        );
      }
    }
  }

  function renderModalTabs() {
    const tabs = [
      { id: "ai", icon: "sparkles", label: "Dự đoán Vịt Misu" },
      { id: "odds", icon: "odds", label: "Kèo Cả Trận & Tài Xỉu" },
      { id: "stats", icon: "chart", label: "Thống kê" },
      { id: "timeline", icon: "clock", label: "Diễn biến" },
      { id: "lineups", icon: "users", label: "Đội hình" },
    ];
    el("modal-tabs").innerHTML = tabs
      .map(
        (t) =>
          `<button type="button" role="tab" aria-selected="${state.modalTab === t.id}" class="seg-btn ${state.modalTab === t.id ? "active" : ""}" onclick="window.WH_APP.switchModalTab('${t.id}')">${R.icon(t.icon, 14)}<span>${t.label}</span></button>`
      )
      .join("");
  }

  function switchModalTab(tabId) {
    state.modalTab = tabId;
    renderModalTabs();
    if (state.activeMatch) {
      el("modal-body").innerHTML = R.renderMatchModalBody(
        state.activeMatch,
        state.activeMatchDetail,
        state.activeMatchPred,
        tabId
      );
    }
  }

  function closeMatchModal() {
    const backdrop = el("match-modal");
    if (backdrop && !backdrop.classList.contains("hidden")) {
      backdrop.classList.add("hidden");
      document.body.style.overflow = "";
      if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === "function") {
        state.lastFocusedEl.focus();
      }
      state.lastFocusedEl = null;
    }
    state.activeMatch = null;
  }

  // =========================================================================
  // ZALO BOT DAILY NOTIFICATION MODAL (05:45 AM VN AUTO CRON + TEST)
  // =========================================================================
  const ZALO_STORAGE_KEY = "wh_zalo_bot_cfg_v1";

  function loadZaloDraft() {
    try {
      const raw = localStorage.getItem(ZALO_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function saveZaloDraft() {
    const cfg = {
      botToken: el("zalo-bot-token")?.value?.trim() || "",
      chatId: el("zalo-chat-id")?.value?.trim() || "",
      dayMode: el("zalo-day-mode")?.value || "auto",
      sendMode: el("zalo-send-mode")?.value || "image",
      apiMode: el("zalo-api-mode")?.value || "bot",
    };
    try {
      localStorage.setItem(ZALO_STORAGE_KEY, JSON.stringify(cfg));
    } catch (_) {}
    return cfg;
  }

  function showZaloFeedback(type, msg) {
    const box = el("zalo-feedback");
    if (!box) return;
    if (!msg) {
      box.className = "hidden";
      box.innerHTML = "";
      return;
    }
    box.className = `alert-banner ${type}`;
    box.innerHTML = `<span>${R.esc(msg)}</span>`;
  }

  async function refreshZaloServerStatus() {
    const statusBox = el("zalo-server-status");
    if (!statusBox) return;
    try {
      const resp = await fetch("/api/zalo-notify?status=1");
      const data = await resp.json();
      const fmtLabel = data?.defaultSendMode === "text" ? "Văn bản" : "Hình ảnh PNG";
      if (data?.configured) {
        statusBox.className = "alert-banner info";
        statusBox.innerHTML = `${R.icon("check", 16)}<span><strong>Lịch tự động 05:45 sáng (VN) đã sẵn sàng:</strong> Tự động gửi dạng <strong>${R.esc(fmtLabel)}</strong> mỗi sáng khi có lịch hoặc kết quả (chế độ: <strong>${R.esc(data.defaultDayMode)}</strong>).</span>`;
      } else {
        statusBox.className = "alert-banner warning";
        statusBox.innerHTML = `${R.icon("info", 16)}<span><strong>Lịch tự động 05:45 sáng (VN) đã bật qua GitHub Actions (chỉ gửi khi có lịch hoặc kết quả).</strong> Bạn có thể nhập Bot Token &amp; Chat ID bên dưới để test ngay, sau đó thêm vào biến môi trường Vercel để chạy tự động mỗi sáng.</span>`;
      }
    } catch (_) {
      statusBox.className = "alert-banner warning";
      statusBox.innerHTML = `${R.icon("info", 16)}<span>Không thể kiểm tra trạng thái server — đảm bảo ứng dụng đang chạy qua Vercel hoặc <code>dev_server.py</code>.</span>`;
    }
  }

  async function openZaloModal() {
    state.lastFocusedEl = document.activeElement;
    const modal = el("zalo-modal");
    if (!modal) return;

    const draft = loadZaloDraft();
    if (el("zalo-bot-token")) el("zalo-bot-token").value = draft.botToken || "";
    if (el("zalo-chat-id")) el("zalo-chat-id").value = draft.chatId || "";
    if (el("zalo-day-mode")) el("zalo-day-mode").value = draft.dayMode || "auto";
    if (el("zalo-send-mode")) el("zalo-send-mode").value = draft.sendMode || "image";
    if (el("zalo-api-mode")) el("zalo-api-mode").value = draft.apiMode || "bot";

    showZaloFeedback("", "");
    modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";

    const closeBtn = el("zalo-modal-close-btn");
    if (closeBtn) closeBtn.focus();

    refreshZaloServerStatus();
    previewZaloDigest();
  }

  function closeZaloModal() {
    const modal = el("zalo-modal");
    if (modal && !modal.classList.contains("hidden")) {
      modal.classList.add("hidden");
      document.body.style.overflow = "";
      if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === "function") {
        state.lastFocusedEl.focus();
      }
      state.lastFocusedEl = null;
    }
  }

  async function previewZaloDigest() {
    const pre = el("zalo-preview-text");
    const imgWrap = el("zalo-preview-img-wrap");
    const imgEl = el("zalo-preview-img");
    const dlLink = el("zalo-preview-download");
    const meta = el("zalo-preview-meta");
    const dayMode = el("zalo-day-mode")?.value || "auto";
    const sendMode = el("zalo-send-mode")?.value || "image";
    const apiMode = el("zalo-api-mode")?.value || "bot";
    const showImage = sendMode !== "text" && apiMode === "bot";

    if (showImage) {
      if (pre) {
        pre.textContent = "Đang tạo hình ảnh PNG lịch thi đấu & kết quả...";
        pre.classList.remove("hidden");
      }
      if (imgWrap) imgWrap.classList.add("hidden");
      const imgUrl = `/api/zalo-notify?preview=image&day=${encodeURIComponent(dayMode)}&_t=${Date.now()}`;
      if (dlLink) {
        dlLink.href = `/api/zalo-notify?preview=image&day=${encodeURIComponent(dayMode)}`;
        dlLink.classList.remove("hidden");
      }
      if (meta) meta.textContent = "Đang tạo ảnh PNG...";
      if (imgEl) {
        imgEl.onload = () => {
          if (pre) pre.classList.add("hidden");
          if (imgWrap) imgWrap.classList.remove("hidden");
          if (meta) meta.textContent = `PNG ${imgEl.naturalWidth}×${imgEl.naturalHeight}px`;
        };
        imgEl.onerror = () => {
          if (imgWrap) imgWrap.classList.add("hidden");
          if (pre) {
            pre.classList.remove("hidden");
            pre.textContent = "Không tạo được ảnh PNG xem trước. Hãy thử chuyển sang chế độ Văn bản hoặc tải lại.";
          }
          if (meta) meta.textContent = "Lỗi tạo ảnh";
        };
        imgEl.src = imgUrl;
      }
      return;
    }

    if (imgWrap) imgWrap.classList.add("hidden");
    if (dlLink) dlLink.classList.add("hidden");
    if (pre) {
      pre.classList.remove("hidden");
      pre.textContent = "Đang tổng hợp lịch thi đấu trực tiếp từ SoccerData (ESPN)...";
    }
    try {
      const resp = await fetch(`/api/zalo-notify?preview=1&day=${encodeURIComponent(dayMode)}`);
      const data = await resp.json();
      if (!data?.ok) throw new Error(data?.error || "Không thể tạo bản xem trước");
      if (pre) pre.textContent = data.fullText || "";
      if (meta) {
        meta.textContent = `${data.totalMatches} trận · ${data.fullText.length} ký tự (${data.chunks?.length || 1} tin)`;
      }
    } catch (err) {
      if (pre) pre.textContent = `Lỗi tải xem trước: ${err.message}`;
    }
  }

  async function testZaloBot() {
    const cfg = saveZaloDraft();
    const btn = el("btn-zalo-test");
    if (btn) btn.disabled = true;
    showZaloFeedback("info", "Đang xác thực Bot Token với Zalo Bot API...");
    try {
      const resp = await fetch("/api/zalo-notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test_bot",
          botToken: cfg.botToken,
          apiMode: cfg.apiMode,
        }),
      });
      const data = await resp.json();
      if (!data?.ok) {
        showZaloFeedback("error", `Xác thực thất bại: ${data?.error || "Token không hợp lệ"}`);
      } else if (data.bot) {
        showZaloFeedback(
          "info",
          `Kết nối Bot thành công: ${data.bot.display_name || data.bot.name || "Zalo Bot"} (ID: ${data.bot.id || "OK"})`
        );
      } else {
        showZaloFeedback("info", data.note || "Kết nối Zalo API thành công!");
      }
    } catch (err) {
      showZaloFeedback("error", `Lỗi kết nối: ${err.message}`);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async function sendZaloNow() {
    const cfg = saveZaloDraft();
    const btn = el("btn-zalo-send");
    if (btn) btn.disabled = true;
    const isImg = cfg.sendMode !== "text" && cfg.apiMode === "bot";
    showZaloFeedback(
      "info",
      isImg ? "Đang tạo ảnh PNG & gửi qua Zalo sendPhoto..." : "Đang gửi thông báo lịch thi đấu tới Bot Zalo..."
    );
    try {
      const resp = await fetch("/api/zalo-notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_now",
          botToken: cfg.botToken,
          chatId: cfg.chatId,
          dayMode: cfg.dayMode,
          sendMode: cfg.sendMode,
          apiMode: cfg.apiMode,
        }),
      });
      const data = await resp.json();
      if (!data?.ok) {
        showZaloFeedback("error", `Gửi thất bại: ${data?.error || "Kiểm tra lại Bot Token & Chat ID"}`);
      } else {
        const sentImage = Array.isArray(data.deliveries) && data.deliveries.some((d) => d.format === "image");
        const fellBack = Array.isArray(data.deliveries) && data.deliveries.some((d) => d.format === "text_fallback");
        const detail = sentImage
          ? "dạng hình ảnh PNG"
          : fellBack
          ? "dạng văn bản dự phòng"
          : `${data.chunksSent} tin nhắn`;
        showZaloFeedback("info", `Đã gửi thành công ${data.totalMatches} trận (${detail}) tới Zalo!`);
      }
    } catch (err) {
      showZaloFeedback("error", `Lỗi gửi tin: ${err.message}`);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function isScorersExpanded(matchId) {
    return state.expandedScorerIds.has(String(matchId));
  }

  function toggleMatchScorers(matchId) {
    const id = String(matchId || "");
    if (!id) return;
    const nextOpen = !state.expandedScorerIds.has(id);
    if (nextOpen) state.expandedScorerIds.add(id);
    else state.expandedScorerIds.delete(id);

    const panel = document.getElementById(`scorers-${id}`);
    if (panel) panel.classList.toggle("hidden", !nextOpen);

    const card = panel?.closest(".match-row");
    if (card) {
      card.classList.toggle("is-expanded", nextOpen);
      const body = card.querySelector(".match-body.is-clickable");
      if (body) body.setAttribute("aria-expanded", nextOpen ? "true" : "false");
      const btn = card.querySelector(".scorers-toggle-btn");
      if (btn) {
        btn.classList.toggle("is-open", nextOpen);
        btn.setAttribute("aria-expanded", nextOpen ? "true" : "false");
      }
    }
  }

  function init() {
    const seasonEl = el("season-badge");
    if (seasonEl) seasonEl.textContent = `Mùa ${getSeasonLabel()}`;

    const modal = el("match-modal");
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeMatchModal();
      });
    }
    const zaloModal = el("zalo-modal");
    if (zaloModal) {
      zaloModal.addEventListener("click", (e) => {
        if (e.target === zaloModal) closeZaloModal();
      });
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeMatchModal();
        closeZaloModal();
      }
    });

    renderCurrentView(false);
  }

  return {
    init,
    switchView,
    setDateMode,
    setCustomDate,
    shiftSelectedDate,
    selectLeague,
    setSimLeague,
    setSimHome,
    setSimAway,
    swapSimTeams,
    setAnalyticsSubTab,
    sortAnalytics,
    handleSearch,
    jumpToStandings,
    jumpToLeagueStats,
    refreshAll,
    isScorersExpanded,
    toggleMatchScorers,
    openMatchModal,
    switchModalTab,
    closeMatchModal,
    openZaloModal,
    closeZaloModal,
    saveZaloDraft,
    previewZaloDigest,
    testZaloBot,
    sendZaloNow,
  };
})();

document.addEventListener("DOMContentLoaded", () => window.WH_APP.init());
