(() => {
  "use strict";

  const STORAGE_KEY = "attendtrack_data_v1";
  const THEME_KEY = "attendtrack_theme_v1";
  const STATUS_TYPES = ["present", "absent", "late", "excused"];

  const VIEW_META = {
    overview: {
      title: "Attendance Overview",
      subtitle: "Daily summary, trends, and class insights",
      showKpi: true,
    },
    attendance: {
      title: "Mark Attendance",
      subtitle: "Record daily statuses and remarks per student",
      showKpi: true,
    },
    students: {
      title: "Students Directory",
      subtitle: "Manage enrolled students and view term profiles",
      showKpi: false,
    },
    reports: {
      title: "Reports & At-Risk Analytics",
      subtitle: "Cumulative attendance standing and CSV exports",
      showKpi: false,
    },
  };

  // --- Date & Formatting Helpers ---
  function toISODate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function getTodayISO() {
    return toISODate(new Date());
  }

  function shiftISO(isoDate, deltaDays) {
    const [y, m, d] = isoDate.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + deltaDays);
    return toISODate(dt);
  }

  function formatShortDate(isoDate) {
    const [y, m, d] = isoDate.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }

  function formatWeekday(isoDate) {
    const [y, m, d] = isoDate.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString(undefined, { weekday: "short" });
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getInitials(name) {
    const parts = String(name || "").trim().split(/\s+/);
    if (!parts[0]) return "?";
    return ((parts[0][0] || "") + (parts[1]?.[0] || "")).toUpperCase();
  }

  // --- Seed Sample Data ---
  function createSeedData() {
    const today = getTodayISO();
    const students = [
      { id: "s1", roll: "CS-101", name: "Aarav Sharma", className: "CS-101", email: "aarav.sharma@campus.edu", phone: "+1 (555) 210-4401" },
      { id: "s2", roll: "CS-102", name: "Maya Lin", className: "CS-101", email: "maya.lin@campus.edu", phone: "+1 (555) 210-4402" },
      { id: "s3", roll: "CS-103", name: "Liam O'Connor", className: "CS-101", email: "liam.oconnor@campus.edu", phone: "+1 (555) 210-4403" },
      { id: "s4", roll: "CS-104", name: "Priya Nair", className: "CS-101", email: "priya.nair@campus.edu", phone: "+1 (555) 210-4404" },
      { id: "s5", roll: "DS-201", name: "Noah Patel", className: "DS-202", email: "noah.patel@campus.edu", phone: "+1 (555) 210-4405" },
      { id: "s6", roll: "DS-202", name: "Sofia Rodriguez", className: "DS-202", email: "sofia.rodriguez@campus.edu", phone: "+1 (555) 210-4406" },
      { id: "s7", roll: "DS-203", name: "Ethan Brooks", className: "DS-202", email: "ethan.brooks@campus.edu", phone: "+1 (555) 210-4407" },
      { id: "s8", roll: "DS-204", name: "Zara Al-Mansoor", className: "DS-202", email: "zara.mansoor@campus.edu", phone: "+1 (555) 210-4408" },
      { id: "s9", roll: "AI-301", name: "Lucas Kim", className: "AI-301", email: "lucas.kim@campus.edu", phone: "+1 (555) 210-4409" },
      { id: "s10", roll: "AI-302", name: "Hannah Weber", className: "AI-301", email: "hannah.weber@campus.edu", phone: "+1 (555) 210-4410" },
      { id: "s11", roll: "AI-303", name: "Devon Carter", className: "AI-301", email: "devon.carter@campus.edu", phone: "+1 (555) 210-4411" },
      { id: "s12", roll: "AI-304", name: "Ananya Verma", className: "AI-301", email: "ananya.verma@campus.edu", phone: "+1 (555) 210-4412" },
    ];

    // Generate 10 days of realistic attendance history ending today
    const records = {};
    const patterns = {
      s1: ["present", "present", "present", "present", "present", "present", "present", "present", "present", "present"],
      s2: ["present", "present", "late", "present", "present", "present", "present", "present", "present", "present"],
      s3: ["absent", "present", "absent", "late", "present", "absent", "absent", "present", "absent", "absent"],
      s4: ["present", "present", "present", "excused", "present", "present", "present", "present", "present", "present"],
      s5: ["present", "late", "present", "present", "absent", "present", "present", "present", "late", "present"],
      s6: ["present", "present", "present", "present", "present", "present", "present", "present", "present", "present"],
      s7: ["absent", "absent", "late", "present", "absent", "absent", "present", "absent", "absent", "late"],
      s8: ["present", "present", "present", "present", "excused", "present", "present", "present", "present", "present"],
      s9: ["present", "present", "late", "present", "present", "present", "late", "present", "present", "present"],
      s10: ["present", "present", "present", "present", "present", "present", "present", "present", "excused", "present"],
      s11: ["late", "absent", "present", "absent", "present", "late", "absent", "present", "absent", "present"],
      s12: ["present", "present", "present", "present", "present", "present", "present", "present", "present", "present"],
    };

    const notesByStatus = {
      late: "Arrived 10m late",
      excused: "Medical note submitted",
      absent: "Unexcused absence",
    };

    for (let offset = -9; offset <= 0; offset++) {
      const dateIso = shiftISO(today, offset);
      const idx = offset + 9;
      records[dateIso] = {};
      students.forEach((stu) => {
        const status = patterns[stu.id][idx];
        records[dateIso][stu.id] = {
          status,
          note: offset === 0 && notesByStatus[status] ? notesByStatus[status] : "",
        };
      });
    }

    return { students, records };
  }

  // --- State ---
  let state = {
    data: loadData(),
    activeView: "overview",
    selectedClass: "ALL",
    selectedDate: getTodayISO(),
    attendanceSearch: "",
    statusFilter: "ALL",
    directorySearch: "",
    onlyAtRisk: false,
  };

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.students) && typeof parsed.records === "object" && parsed.records !== null) {
          return parsed;
        }
      }
    } catch {
      // Fallback to seed data if storage is unavailable or corrupted
    }
    const seed = createSeedData();
    saveData(seed);
    return seed;
  }

  function saveData(dataObj = state.data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dataObj));
    } catch {
      // Ignore quota errors in restricted browsing modes
    }
  }

  // --- Attendance Calculation Helpers ---
  function getClasses() {
    const set = new Set(state.data.students.map((s) => s.className).filter(Boolean));
    return Array.from(set).sort();
  }

  function getFilteredStudents(searchQuery = "") {
    const q = searchQuery.trim().toLowerCase();
    return state.data.students.filter((s) => {
      if (state.selectedClass !== "ALL" && s.className !== state.selectedClass) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.roll.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q) ||
        (s.email || "").toLowerCase().includes(q)
      );
    });
  }

  function getStudentDayRecord(dateIso, studentId) {
    return state.data.records?.[dateIso]?.[studentId] || { status: "unmarked", note: "" };
  }

  function setStudentDayStatus(dateIso, studentId, status) {
    if (!state.data.records[dateIso]) state.data.records[dateIso] = {};
    const prev = state.data.records[dateIso][studentId] || { status: "unmarked", note: "" };
    state.data.records[dateIso][studentId] = { ...prev, status };
    saveData();
  }

  function setStudentDayNote(dateIso, studentId, note) {
    if (!state.data.records[dateIso]) state.data.records[dateIso] = {};
    const prev = state.data.records[dateIso][studentId] || { status: "unmarked", note: "" };
    state.data.records[dateIso][studentId] = { ...prev, note };
    saveData();
  }

  function computeStudentStats(studentId) {
    const dates = Object.keys(state.data.records).sort();
    let present = 0;
    let late = 0;
    let absent = 0;
    let excused = 0;
    let marked = 0;

    dates.forEach((d) => {
      const rec = state.data.records[d]?.[studentId];
      if (!rec || !rec.status || rec.status === "unmarked") return;
      marked++;
      if (rec.status === "present") present++;
      else if (rec.status === "late") late++;
      else if (rec.status === "absent") absent++;
      else if (rec.status === "excused") excused++;
    });

    // Present + Late + Excused count as attended for standing (or Present + 0.5*Late)
    // Using standard school formula: (Present + Late) / (Present + Late + Absent) so excused doesn't penalize
    const countable = present + late + absent;
    const rate = countable > 0 ? Math.round(((present + late * 0.5) / countable) * 100) : 100;

    return { present, late, absent, excused, marked, rate };
  }

  function computeDayCounts(dateIso, studentsList) {
    const counts = { present: 0, absent: 0, late: 0, excused: 0, unmarked: 0 };
    studentsList.forEach((s) => {
      const st = getStudentDayRecord(dateIso, s.id).status;
      if (counts[st] !== undefined) counts[st]++;
      else counts.unmarked++;
    });
    return counts;
  }

  // --- DOM Elements ---
  const el = {
    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebarBackdrop"),
    menuToggleBtn: document.getElementById("menuToggleBtn"),
    navItems: document.querySelectorAll(".nav-item"),
    pageTitle: document.getElementById("pageTitle"),
    pageSubtitle: document.getElementById("pageSubtitle"),
    classFilter: document.getElementById("classFilter"),
    dateFilter: document.getElementById("dateFilter"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    exportSummaryCsvBtn: document.getElementById("exportSummaryCsvBtn"),
    addStudentBtn: document.getElementById("addStudentBtn"),
    themeToggleBtn: document.getElementById("themeToggleBtn"),
    themeIconSun: document.getElementById("themeIconSun"),
    themeIconMoon: document.getElementById("themeIconMoon"),
    resetDataBtn: document.getElementById("resetDataBtn"),
    viewAtRiskBtn: document.getElementById("viewAtRiskBtn"),
    goToMarkBtn: document.getElementById("goToMarkBtn"),
    sidebarRiskText: document.getElementById("sidebarRiskText"),
    kpiSection: document.getElementById("kpiSection"),
    kpiClassBadge: document.getElementById("kpiClassBadge"),
    kpiTotalStudents: document.getElementById("kpiTotalStudents"),
    kpiTotalSub: document.getElementById("kpiTotalSub"),
    kpiPresentPct: document.getElementById("kpiPresentPct"),
    kpiPresentCount: document.getElementById("kpiPresentCount"),
    kpiPresentSub: document.getElementById("kpiPresentSub"),
    kpiAbsentPct: document.getElementById("kpiAbsentPct"),
    kpiAbsentCount: document.getElementById("kpiAbsentCount"),
    kpiAbsentSub: document.getElementById("kpiAbsentSub"),
    kpiAvgRate: document.getElementById("kpiAvgRate"),
    kpiAvgSub: document.getElementById("kpiAvgSub"),
    trendChartContainer: document.getElementById("trendChartContainer"),
    trendRangeLabel: document.getElementById("trendRangeLabel"),
    breakdownDateLabel: document.getElementById("breakdownDateLabel"),
    donutChartContainer: document.getElementById("donutChartContainer"),
    donutLegend: document.getElementById("donutLegend"),
    classBreakdownList: document.getElementById("classBreakdownList"),
    quickRollList: document.getElementById("quickRollList"),
    attendanceSearch: document.getElementById("attendanceSearch"),
    filterPills: document.querySelectorAll(".filter-pill"),
    markAllPresentBtn: document.getElementById("markAllPresentBtn"),
    markAllAbsentBtn: document.getElementById("markAllAbsentBtn"),
    clearDayBtn: document.getElementById("clearDayBtn"),
    attendanceTableBody: document.getElementById("attendanceTableBody"),
    directorySearch: document.getElementById("directorySearch"),
    directoryCountLabel: document.getElementById("directoryCountLabel"),
    studentsTableBody: document.getElementById("studentsTableBody"),
    reportAtRiskCount: document.getElementById("reportAtRiskCount"),
    reportPerfectCount: document.getElementById("reportPerfectCount"),
    reportDaysCount: document.getElementById("reportDaysCount"),
    onlyAtRiskToggle: document.getElementById("onlyAtRiskToggle"),
    reportsTableBody: document.getElementById("reportsTableBody"),
    studentModal: document.getElementById("studentModal"),
    studentModalTitle: document.getElementById("studentModalTitle"),
    closeStudentModalBtn: document.getElementById("closeStudentModalBtn"),
    cancelStudentModalBtn: document.getElementById("cancelStudentModalBtn"),
    studentForm: document.getElementById("studentForm"),
    studentEditId: document.getElementById("studentEditId"),
    studentNameInput: document.getElementById("studentNameInput"),
    studentRollInput: document.getElementById("studentRollInput"),
    studentClassInput: document.getElementById("studentClassInput"),
    studentEmailInput: document.getElementById("studentEmailInput"),
    studentPhoneInput: document.getElementById("studentPhoneInput"),
    classSuggestions: document.getElementById("classSuggestions"),
    detailModal: document.getElementById("detailModal"),
    detailModalTitle: document.getElementById("detailModalTitle"),
    detailModalSub: document.getElementById("detailModalSub"),
    detailModalBody: document.getElementById("detailModalBody"),
    closeDetailModalBtn: document.getElementById("closeDetailModalBtn"),
    toast: document.getElementById("toast"),
  };

  let toastTimer = null;
  function showToast(message) {
    el.toast.textContent = message;
    el.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.add("hidden");
    }, 2600);
  }

  // --- Theme Management ---
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = saved || (prefersDark ? "dark" : "light");
    applyTheme(theme);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
    if (theme === "dark") {
      el.themeIconSun.classList.remove("hidden");
      el.themeIconMoon.classList.add("hidden");
    } else {
      el.themeIconSun.classList.add("hidden");
      el.themeIconMoon.classList.remove("hidden");
    }
  }

  // --- Rendering ---
  function populateClassFilter() {
    const classes = getClasses();
    const prev = state.selectedClass;
    el.classFilter.innerHTML = `<option value="ALL">All Classes (${classes.length})</option>` +
      classes.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
    el.classFilter.value = classes.includes(prev) ? prev : "ALL";
    state.selectedClass = el.classFilter.value;

    el.classSuggestions.innerHTML = classes.map((c) => `<option value="${escapeHtml(c)}"></option>`).join("");
  }

  function renderSidebarAlert() {
    const atRisk = state.data.students.filter((s) => computeStudentStats(s.id).rate < 75);
    if (atRisk.length === 0) {
      el.sidebarRiskText.textContent = "All students are above the 75% attendance threshold.";
    } else {
      el.sidebarRiskText.textContent = `${atRisk.length} student${atRisk.length > 1 ? "s" : ""} currently below 75% attendance.`;
    }
  }

  function renderKPIs() {
    const students = getFilteredStudents();
    const total = students.length;
    const counts = computeDayCounts(state.selectedDate, students);
    const presentTotal = counts.present + counts.late;
    const presentPct = total > 0 ? Math.round((presentTotal / total) * 100) : 0;
    const absentLateTotal = counts.absent + counts.late;
    const absentPct = total > 0 ? Math.round((counts.absent / total) * 100) : 0;

    let rateSum = 0;
    students.forEach((s) => {
      rateSum += computeStudentStats(s.id).rate;
    });
    const avgRate = total > 0 ? Math.round(rateSum / total) : 0;

    el.kpiClassBadge.textContent = state.selectedClass === "ALL" ? "All Classes" : state.selectedClass;
    el.kpiTotalStudents.textContent = total;
    el.kpiTotalSub.textContent = `${getClasses().length} active class${getClasses().length === 1 ? "" : "es"}`;

    el.kpiPresentCount.textContent = counts.present;
    el.kpiPresentPct.textContent = `${presentPct}%`;
    el.kpiPresentSub.textContent = `${counts.excused} excused · ${counts.unmarked} unmarked`;

    el.kpiAbsentCount.textContent = absentLateTotal;
    el.kpiAbsentPct.textContent = `${absentPct}% abs`;
    el.kpiAbsentSub.textContent = `${counts.absent} absent, ${counts.late} late`;

    el.kpiAvgRate.textContent = `${avgRate}%`;
    const totalDays = Object.keys(state.data.records).length;
    el.kpiAvgSub.textContent = `Across ${totalDays} recorded day${totalDays === 1 ? "" : "s"}`;
  }

  function renderTrendChart() {
    const students = getFilteredStudents();
    const dates = [];
    for (let i = -6; i <= 0; i++) {
      dates.push(shiftISO(state.selectedDate, i));
    }
    el.trendRangeLabel.textContent = `${formatShortDate(dates[0])} – ${formatShortDate(dates[6])}`;

    const points = dates.map((d) => {
      const counts = computeDayCounts(d, students);
      const marked = students.length - counts.unmarked;
      const pct = marked > 0 ? Math.round(((counts.present + counts.late * 0.5) / marked) * 100) : 0;
      return { date: d, pct, hasData: marked > 0, present: counts.present, marked };
    });

    const width = 560;
    const height = 210;
    const padL = 38;
    const padR = 16;
    const padT = 18;
    const padB = 34;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const barW = 36;
    const step = plotW / points.length;

    let gridLines = "";
    [0, 25, 50, 75, 100].forEach((val) => {
      const y = padT + plotH - (val / 100) * plotH;
      gridLines += `
        <line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="var(--border)" stroke-dasharray="3 3" />
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="var(--text-muted)">${val}%</text>
      `;
    });

    let bars = "";
    points.forEach((pt, idx) => {
      const x = padL + idx * step + (step - barW) / 2;
      const barH = pt.hasData ? Math.max(4, (pt.pct / 100) * plotH) : 4;
      const y = padT + plotH - barH;
      const fill = !pt.hasData
        ? "var(--border)"
        : pt.pct >= 85
          ? "var(--present)"
          : pt.pct >= 75
            ? "var(--primary)"
            : "var(--absent)";
      const isSelected = pt.date === state.selectedDate;

      bars += `
        <g>
          <title>${formatShortDate(pt.date)}: ${pt.hasData ? pt.pct + "% (" + pt.present + "/" + pt.marked + " present)" : "No records"}</title>
          <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="6" fill="${fill}" opacity="${isSelected ? "1" : "0.82"}" />
          ${pt.hasData ? `<text x="${x + barW / 2}" y="${y - 6}" text-anchor="middle" font-size="11" font-weight="600" fill="var(--text)">${pt.pct}%</text>` : ""}
          <text x="${x + barW / 2}" y="${height - 10}" text-anchor="middle" font-size="11" font-weight="${isSelected ? "700" : "500"}" fill="${isSelected ? "var(--primary)" : "var(--text-muted)"}">${formatWeekday(pt.date)}</text>
        </g>
      `;
    });

    el.trendChartContainer.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="7 day attendance bar chart">
        ${gridLines}
        ${bars}
      </svg>
    `;
  }

  function renderDonutChart() {
    const students = getFilteredStudents();
    const counts = computeDayCounts(state.selectedDate, students);
    const total = students.length || 1;
    el.breakdownDateLabel.textContent = `${formatShortDate(state.selectedDate)} distribution`;

    const segments = [
      { key: "present", label: "Present", count: counts.present, color: "var(--present)" },
      { key: "late", label: "Late", count: counts.late, color: "var(--late)" },
      { key: "absent", label: "Absent", count: counts.absent, color: "var(--absent)" },
      { key: "excused", label: "Excused", count: counts.excused, color: "var(--excused)" },
      { key: "unmarked", label: "Unmarked", count: counts.unmarked, color: "var(--border)" },
    ];

    const r = 62;
    const cx = 84;
    const cy = 84;
    const circumference = 2 * Math.PI * r;
    let offset = 0;

    const arcs = segments
      .filter((seg) => seg.count > 0)
      .map((seg) => {
        const dash = (seg.count / total) * circumference;
        const arc = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${seg.color}" stroke-width="20" stroke-dasharray="${dash} ${circumference}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${cx} ${cy})" />`;
        offset += dash;
        return arc;
      })
      .join("");

    const markedCount = students.length - counts.unmarked;
    const pct = markedCount > 0 ? Math.round(((counts.present + counts.late) / markedCount) * 100) : 0;

    el.donutChartContainer.innerHTML = `
      <svg viewBox="0 0 168 168" role="img" aria-label="Attendance status breakdown donut chart">
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--surface-alt)" stroke-width="20" />
        ${arcs}
        <text x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="22" font-weight="700" fill="var(--text)">${pct}%</text>
        <text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="11" fill="var(--text-muted)">Attended</text>
      </svg>
    `;

    el.donutLegend.innerHTML = segments
      .map(
        (seg) => `
      <li class="legend-item">
        <span class="legend-label">
          <span class="legend-dot" style="background:${seg.color}"></span>
          <span>${seg.label}</span>
        </span>
        <strong>${seg.count}</strong>
      </li>
    `
      )
      .join("");
  }

  function renderClassBreakdown() {
    const classes = getClasses();
    if (classes.length === 0) {
      el.classBreakdownList.innerHTML = `<div class="empty-state">No classes found. Add a student to create a class.</div>`;
      return;
    }

    el.classBreakdownList.innerHTML = classes
      .map((cls) => {
        const clsStudents = state.data.students.filter((s) => s.className === cls);
        const avg = clsStudents.length
          ? Math.round(clsStudents.reduce((acc, s) => acc + computeStudentStats(s.id).rate, 0) / clsStudents.length)
          : 0;
        const color = avg >= 85 ? "var(--present)" : avg >= 75 ? "var(--primary)" : "var(--absent)";
        return `
          <div class="class-progress-row">
            <div class="class-progress-top">
              <span>${escapeHtml(cls)} <span class="muted-text">(${clsStudents.length} students)</span></span>
              <span>${avg}%</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${avg}%; background:${color}"></div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function statusButtonsHtml(studentId, currentStatus) {
    return `
      <div class="status-group" data-student-id="${escapeHtml(studentId)}">
        ${STATUS_TYPES.map((st) => {
          const label = st.charAt(0).toUpperCase() + st.slice(1);
          const active = currentStatus === st ? `active ${st}` : "";
          return `<button type="button" class="status-btn ${active}" data-action="set-status" data-status="${st}">${label}</button>`;
        }).join("")}
      </div>
    `;
  }

  function renderQuickRoll() {
    const students = getFilteredStudents().slice(0, 5);
    if (students.length === 0) {
      el.quickRollList.innerHTML = `<div class="empty-state">No students match the selected class filter.</div>`;
      return;
    }

    el.quickRollList.innerHTML = students
      .map((stu) => {
        const rec = getStudentDayRecord(state.selectedDate, stu.id);
        return `
          <div class="quick-roll-item">
            <div class="student-mini">
              <div class="avatar">${escapeHtml(getInitials(stu.name))}</div>
              <div>
                <button type="button" class="student-name-btn" data-action="open-detail" data-student-id="${escapeHtml(stu.id)}">${escapeHtml(stu.name)}</button>
                <div class="muted-text">${escapeHtml(stu.roll)} &middot; ${escapeHtml(stu.className)}</div>
              </div>
            </div>
            ${statusButtonsHtml(stu.id, rec.status)}
          </div>
        `;
      })
      .join("");
  }

  function renderAttendanceTable() {
    const students = getFilteredStudents(state.attendanceSearch).filter((s) => {
      if (state.statusFilter === "ALL") return true;
      return getStudentDayRecord(state.selectedDate, s.id).status === state.statusFilter;
    });

    if (students.length === 0) {
      el.attendanceTableBody.innerHTML = `<tr><td colspan="6" class="empty-state">No students match your current filter for ${formatShortDate(state.selectedDate)}.</td></tr>`;
      return;
    }

    el.attendanceTableBody.innerHTML = students
      .map((stu) => {
        const rec = getStudentDayRecord(state.selectedDate, stu.id);
        const stats = computeStudentStats(stu.id);
        const rateClass = stats.rate >= 85 ? "good" : stats.rate >= 75 ? "warn" : "risk";
        return `
          <tr>
            <td>
              <div class="student-mini">
                <div class="avatar">${escapeHtml(getInitials(stu.name))}</div>
                <button type="button" class="student-name-btn" data-action="open-detail" data-student-id="${escapeHtml(stu.id)}">${escapeHtml(stu.name)}</button>
              </div>
            </td>
            <td>${escapeHtml(stu.roll)}</td>
            <td><span class="badge neutral">${escapeHtml(stu.className)}</span></td>
            <td>${statusButtonsHtml(stu.id, rec.status)}</td>
            <td>
              <input
                type="text"
                class="note-input"
                placeholder="Add remark..."
                value="${escapeHtml(rec.note)}"
                data-action="edit-note"
                data-student-id="${escapeHtml(stu.id)}"
              />
            </td>
            <td class="text-right"><span class="badge ${rateClass}">${stats.rate}%</span></td>
          </tr>
        `;
      })
      .join("");
  }

  function renderStudentsDirectory() {
    const students = getFilteredStudents(state.directorySearch);
    el.directoryCountLabel.textContent = `${students.length} student${students.length === 1 ? "" : "s"}`;

    if (students.length === 0) {
      el.studentsTableBody.innerHTML = `<tr><td colspan="7" class="empty-state">No students found. Click "Add Student" to enroll someone.</td></tr>`;
      return;
    }

    el.studentsTableBody.innerHTML = students
      .map((stu) => {
        const stats = computeStudentStats(stu.id);
        const rateClass = stats.rate >= 85 ? "good" : stats.rate >= 75 ? "warn" : "risk";
        return `
          <tr>
            <td>
              <div class="student-mini">
                <div class="avatar">${escapeHtml(getInitials(stu.name))}</div>
                <button type="button" class="student-name-btn" data-action="open-detail" data-student-id="${escapeHtml(stu.id)}">${escapeHtml(stu.name)}</button>
              </div>
            </td>
            <td>${escapeHtml(stu.roll)}</td>
            <td><span class="badge neutral">${escapeHtml(stu.className)}</span></td>
            <td class="muted-text">${escapeHtml(stu.email || "—")}</td>
            <td>${stats.present + stats.late} / ${stats.present + stats.late + stats.absent}</td>
            <td><span class="badge ${rateClass}">${stats.rate}%</span></td>
            <td class="text-right">
              <button type="button" class="btn-ghost btn-sm" data-action="edit-student" data-student-id="${escapeHtml(stu.id)}">Edit</button>
              <button type="button" class="btn-ghost btn-sm danger-text" data-action="delete-student" data-student-id="${escapeHtml(stu.id)}">Remove</button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function renderReports() {
    const students = getFilteredStudents();
    const enriched = students.map((s) => ({ student: s, stats: computeStudentStats(s.id) }));
    const atRiskCount = enriched.filter((x) => x.stats.rate < 75).length;
    const perfectCount = enriched.filter((x) => x.stats.rate === 100 && x.stats.marked > 0).length;

    el.reportAtRiskCount.textContent = atRiskCount;
    el.reportPerfectCount.textContent = perfectCount;
    el.reportDaysCount.textContent = Object.keys(state.data.records).length;

    const list = state.onlyAtRisk ? enriched.filter((x) => x.stats.rate < 75) : enriched;
    list.sort((a, b) => a.stats.rate - b.stats.rate);

    if (list.length === 0) {
      el.reportsTableBody.innerHTML = `<tr><td colspan="8" class="empty-state">No students match this report criteria.</td></tr>`;
      return;
    }

    el.reportsTableBody.innerHTML = list
      .map(({ student, stats }) => {
        const standing =
          stats.rate >= 85
            ? `<span class="badge good">Good Standing</span>`
            : stats.rate >= 75
              ? `<span class="badge warn">Watchlist</span>`
              : `<span class="badge risk">At Risk (&lt;75%)</span>`;

        return `
          <tr>
            <td>
              <button type="button" class="student-name-btn" data-action="open-detail" data-student-id="${escapeHtml(student.id)}">${escapeHtml(student.name)}</button>
              <div class="muted-text">${escapeHtml(student.roll)}</div>
            </td>
            <td>${escapeHtml(student.className)}</td>
            <td>${stats.present}</td>
            <td>${stats.late}</td>
            <td>${stats.absent}</td>
            <td>${stats.excused}</td>
            <td><strong>${stats.rate}%</strong></td>
            <td>${standing}</td>
          </tr>
        `;
      })
      .join("");
  }

  function renderAll() {
    populateClassFilter();
    renderSidebarAlert();
    renderKPIs();

    if (state.activeView === "overview") {
      renderTrendChart();
      renderDonutChart();
      renderClassBreakdown();
      renderQuickRoll();
    } else if (state.activeView === "attendance") {
      renderAttendanceTable();
    } else if (state.activeView === "students") {
      renderStudentsDirectory();
    } else if (state.activeView === "reports") {
      renderReports();
    }
  }

  // --- Navigation ---
  function switchView(viewName) {
    state.activeView = viewName;
    el.navItems.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === viewName);
    });

    document.querySelectorAll(".view-section").forEach((sec) => {
      sec.classList.toggle("active", sec.id === `view-${viewName}`);
    });

    const meta = VIEW_META[viewName] || VIEW_META.overview;
    el.pageTitle.textContent = meta.title;
    el.pageSubtitle.textContent = meta.subtitle;
    el.kpiSection.classList.toggle("hidden", !meta.showKpi);

    closeMobileSidebar();
    renderAll();
  }

  function closeMobileSidebar() {
    el.sidebar.classList.remove("open");
    el.sidebarBackdrop.classList.remove("open");
  }

  // --- Modals ---
  function openStudentModal(student = null) {
    if (student) {
      el.studentModalTitle.textContent = "Edit Student";
      el.studentEditId.value = student.id;
      el.studentNameInput.value = student.name;
      el.studentRollInput.value = student.roll;
      el.studentClassInput.value = student.className;
      el.studentEmailInput.value = student.email || "";
      el.studentPhoneInput.value = student.phone || "";
    } else {
      el.studentModalTitle.textContent = "Add New Student";
      el.studentForm.reset();
      el.studentEditId.value = "";
      if (state.selectedClass !== "ALL") {
        el.studentClassInput.value = state.selectedClass;
      }
    }
    el.studentModal.classList.remove("hidden");
    el.studentNameInput.focus();
  }

  function closeStudentModal() {
    el.studentModal.classList.add("hidden");
  }

  function openDetailModal(studentId) {
    const stu = state.data.students.find((s) => s.id === studentId);
    if (!stu) return;

    const stats = computeStudentStats(stu.id);
    const dates = Object.keys(state.data.records).sort().reverse().slice(0, 12);

    el.detailModalTitle.textContent = stu.name;
    el.detailModalSub.textContent = `${stu.roll} · ${stu.className}${stu.email ? " · " + stu.email : ""}${stu.phone ? " · " + stu.phone : ""}`;

    const historyHtml = dates
      .map((d) => {
        const rec = getStudentDayRecord(d, stu.id);
        const st = rec.status;
        const badgeClass =
          st === "present" ? "good" : st === "late" ? "warn" : st === "absent" ? "risk" : "neutral";
        const label = st.charAt(0).toUpperCase() + st.slice(1);
        return `
          <div class="history-row">
            <span><strong>${formatShortDate(d)}</strong> <span class="muted-text">(${formatWeekday(d)})</span></span>
            <span class="muted-text">${escapeHtml(rec.note || "")}</span>
            <span class="badge ${badgeClass}">${label}</span>
          </div>
        `;
      })
      .join("");

    el.detailModalBody.innerHTML = `
      <div class="detail-stats">
        <div class="detail-stat-box"><strong>${stats.rate}%</strong><span>Term Rate</span></div>
        <div class="detail-stat-box"><strong>${stats.present}</strong><span>Present</span></div>
        <div class="detail-stat-box"><strong>${stats.late}</strong><span>Late</span></div>
        <div class="detail-stat-box"><strong>${stats.absent}</strong><span>Absent</span></div>
      </div>
      <h3 style="margin:0 0 10px; font-size:0.94rem;">Recent Attendance Log</h3>
      <div class="history-chips">${historyHtml || '<div class="empty-state">No recorded sessions yet.</div>'}</div>
    `;

    el.detailModal.classList.remove("hidden");
  }

  function closeDetailModal() {
    el.detailModal.classList.add("hidden");
  }

  // --- CSV Export ---
  function downloadCsv(filename, rows) {
    const csv = rows
      .map((row) =>
        row
          .map((cell) => {
            const s = String(cell ?? "").replace(/"/g, '""');
            return `"${s}"`;
          })
          .join(",")
      )
      .join("\r\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function exportDailyCsv() {
    const students = getFilteredStudents();
    const rows = [["Date", "Roll ID", "Student Name", "Class", "Status", "Note"]];
    students.forEach((s) => {
      const rec = getStudentDayRecord(state.selectedDate, s.id);
      rows.push([state.selectedDate, s.roll, s.name, s.className, rec.status, rec.note]);
    });
    downloadCsv(`attendance_${state.selectedDate}.csv`, rows);
    showToast(`Exported attendance for ${state.selectedDate}`);
  }

  function exportSummaryCsv() {
    const students = getFilteredStudents();
    const rows = [["Roll ID", "Student Name", "Class", "Present", "Late", "Absent", "Excused", "Attendance %"]];
    students.forEach((s) => {
      const st = computeStudentStats(s.id);
      rows.push([s.roll, s.name, s.className, st.present, st.late, st.absent, st.excused, `${st.rate}%`]);
    });
    downloadCsv(`attendance_summary_${getTodayISO()}.csv`, rows);
    showToast("Exported cumulative attendance report");
  }

  // --- Event Listeners ---
  function bindEvents() {
    el.navItems.forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });

    el.menuToggleBtn.addEventListener("click", () => {
      el.sidebar.classList.toggle("open");
      el.sidebarBackdrop.classList.toggle("open");
    });

    el.sidebarBackdrop.addEventListener("click", closeMobileSidebar);

    el.classFilter.addEventListener("change", (e) => {
      state.selectedClass = e.target.value;
      renderAll();
    });

    el.dateFilter.value = state.selectedDate;
    el.dateFilter.addEventListener("change", (e) => {
      if (e.target.value) {
        state.selectedDate = e.target.value;
        renderAll();
      }
    });

    el.themeToggleBtn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") || "light";
      applyTheme(current === "dark" ? "light" : "dark");
    });

    el.goToMarkBtn.addEventListener("click", () => switchView("attendance"));

    el.viewAtRiskBtn.addEventListener("click", () => {
      state.onlyAtRisk = true;
      el.onlyAtRiskToggle.checked = true;
      switchView("reports");
    });

    el.exportCsvBtn.addEventListener("click", exportDailyCsv);
    el.exportSummaryCsvBtn.addEventListener("click", exportSummaryCsv);

    // Search & Status filters
    el.attendanceSearch.addEventListener("input", (e) => {
      state.attendanceSearch = e.target.value;
      renderAttendanceTable();
    });

    el.directorySearch.addEventListener("input", (e) => {
      state.directorySearch = e.target.value;
      renderStudentsDirectory();
    });

    el.filterPills.forEach((pill) => {
      pill.addEventListener("click", () => {
        el.filterPills.forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        state.statusFilter = pill.dataset.statusFilter;
        renderAttendanceTable();
      });
    });

    el.onlyAtRiskToggle.addEventListener("change", (e) => {
      state.onlyAtRisk = e.target.checked;
      renderReports();
    });

    // Bulk actions
    function bulkMark(status) {
      const targets = getFilteredStudents(state.attendanceSearch);
      if (!targets.length) return;
      targets.forEach((s) => setStudentDayStatus(state.selectedDate, s.id, status));
      renderAll();
      showToast(`Marked ${targets.length} students as ${status}`);
    }

    el.markAllPresentBtn.addEventListener("click", () => bulkMark("present"));
    el.markAllAbsentBtn.addEventListener("click", () => bulkMark("absent"));
    el.clearDayBtn.addEventListener("click", () => bulkMark("unmarked"));

    // Delegated click handler for status buttons, detail modal, edit, delete
    document.addEventListener("click", (e) => {
      const target = e.target.closest("[data-action]");
      if (!target) return;

      const action = target.dataset.action;
      if (action === "set-status") {
        const group = target.closest("[data-student-id]");
        const studentId = group?.dataset.studentId;
        const status = target.dataset.status;
        if (studentId && status) {
          setStudentDayStatus(state.selectedDate, studentId, status);
          renderAll();
        }
      } else if (action === "open-detail") {
        openDetailModal(target.dataset.studentId);
      } else if (action === "edit-student") {
        const stu = state.data.students.find((s) => s.id === target.dataset.studentId);
        if (stu) openStudentModal(stu);
      } else if (action === "delete-student") {
        const id = target.dataset.studentId;
        const stu = state.data.students.find((s) => s.id === id);
        if (!stu) return;
        if (confirm(`Remove ${stu.name} (${stu.roll}) and their attendance records?`)) {
          state.data.students = state.data.students.filter((s) => s.id !== id);
          Object.keys(state.data.records).forEach((d) => {
            if (state.data.records[d]) delete state.data.records[d][id];
          });
          saveData();
          renderAll();
          showToast(`Removed ${stu.name}`);
        }
      }
    });

    // Note editing
    el.attendanceTableBody.addEventListener("change", (e) => {
      const input = e.target.closest('[data-action="edit-note"]');
      if (!input) return;
      setStudentDayNote(state.selectedDate, input.dataset.studentId, input.value.trim());
      showToast("Saved remark");
    });

    // Student Modal
    el.addStudentBtn.addEventListener("click", () => openStudentModal(null));
    el.closeStudentModalBtn.addEventListener("click", closeStudentModal);
    el.cancelStudentModalBtn.addEventListener("click", closeStudentModal);
    el.studentModal.addEventListener("click", (e) => {
      if (e.target === el.studentModal) closeStudentModal();
    });

    el.studentForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const editId = el.studentEditId.value.trim();
      const name = el.studentNameInput.value.trim();
      const roll = el.studentRollInput.value.trim();
      const className = el.studentClassInput.value.trim();
      const email = el.studentEmailInput.value.trim();
      const phone = el.studentPhoneInput.value.trim();

      if (!name || !roll || !className) return;

      if (editId) {
        const idx = state.data.students.findIndex((s) => s.id === editId);
        if (idx !== -1) {
          state.data.students[idx] = { ...state.data.students[idx], name, roll, className, email, phone };
          showToast(`Updated ${name}`);
        }
      } else {
        const newStudent = {
          id: "s_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          name,
          roll,
          className,
          email,
          phone,
        };
        state.data.students.push(newStudent);
        showToast(`Added ${name}`);
      }

      saveData();
      closeStudentModal();
      renderAll();
    });

    // Detail Modal
    el.closeDetailModalBtn.addEventListener("click", closeDetailModal);
    el.detailModal.addEventListener("click", (e) => {
      if (e.target === el.detailModal) closeDetailModal();
    });

    // Escape closes modals
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeStudentModal();
        closeDetailModal();
        closeMobileSidebar();
      }
    });

    // Reset Demo Data
    el.resetDataBtn.addEventListener("click", () => {
      if (confirm("Restore the initial sample students and 10-day attendance history?")) {
        state.data = createSeedData();
        state.selectedClass = "ALL";
        state.selectedDate = getTodayISO();
        el.dateFilter.value = state.selectedDate;
        saveData();
        renderAll();
        showToast("Demo data restored");
      }
    });
  }

  // --- Boot ---
  initTheme();
  bindEvents();
  renderAll();
})();
