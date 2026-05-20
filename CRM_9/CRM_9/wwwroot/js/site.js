(() => {
    const body = document.body;
    if (!body) return;

    const MODE_KEY = "zaman_layout_mode";
    const COLLAPSE_KEY = "zaman_sidebar_collapsed";
    const THEME_KEY = "zaman_theme_mode";

    const modeToggle = document.getElementById("layout-mode-toggle");
    const modeToggleTop = document.getElementById("layout-mode-toggle-top");
    const themeToggleSide = document.getElementById("theme-toggle-side");
    const themeToggleTop = document.getElementById("theme-toggle-top");
    const sidebarToggle = document.getElementById("sidebar-toggle-btn");
    const sidebarClose = document.getElementById("sidebar-close-btn");
    const sidebarBackdrop = document.getElementById("sidebar-backdrop");
    const sidebarCollapse = document.getElementById("sidebar-collapse-btn");
    const sidebarCollapseTop = document.getElementById("sidebar-collapse-top");

    function isMobile() {
        return window.matchMedia("(max-width: 991.98px)").matches;
    }

    function closeSidebar() {
        body.classList.remove("sidebar-open");
    }

    function openSidebar() {
        body.classList.add("sidebar-open");
    }

    function updateModeButtons(mode) {
        const isTop = mode === "topnav";
        const text = isTop ? "Sol Menüye Geç" : "Üst Menüye Geç";

        if (modeToggle) modeToggle.textContent = text;
        if (modeToggleTop) modeToggleTop.textContent = text;
    }

    function applyMode(mode) {
        const normalized = mode === "topnav" ? "topnav" : "sidebar";

        body.classList.toggle("layout-topnav", normalized === "topnav");
        body.classList.toggle("layout-sidebar", normalized !== "topnav");

        if (normalized === "topnav") {
            body.classList.remove("sidebar-collapsed");
            closeSidebar();
        }

        updateModeButtons(normalized);
        localStorage.setItem(MODE_KEY, normalized);
    }

    function toggleMode() {
        const isTop = body.classList.contains("layout-topnav");
        applyMode(isTop ? "sidebar" : "topnav");
        applyCollapse(body.classList.contains("sidebar-collapsed"));
    }

    function updateCollapseButtons(collapsed) {
        const text = collapsed ? "Menüyü Genişlet" : "Menüyü Daralt";
        if (sidebarCollapse) sidebarCollapse.textContent = text;
        if (sidebarCollapseTop) sidebarCollapseTop.textContent = text;
    }

    function applyCollapse(collapsed) {
        if (body.classList.contains("layout-topnav") || isMobile()) {
            body.classList.remove("sidebar-collapsed");
            updateCollapseButtons(false);
            return;
        }

        body.classList.toggle("sidebar-collapsed", !!collapsed);
        localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0");
        updateCollapseButtons(!!collapsed);
    }

    function toggleCollapse() {
        const collapsed = !body.classList.contains("sidebar-collapsed");
        applyCollapse(collapsed);
    }

    function updateThemeButtons(isDark) {
        const nextText = isDark ? "Aydın Mod" : "Siyah Mod";
        if (themeToggleSide) themeToggleSide.textContent = nextText;
        if (themeToggleTop) themeToggleTop.textContent = nextText;
    }

    function applyTheme(theme) {
        const normalized = theme === "dark" ? "dark" : "light";
        const isDark = normalized === "dark";

        body.classList.toggle("theme-dark", isDark);
        localStorage.setItem(THEME_KEY, normalized);
        updateThemeButtons(isDark);
    }

    function toggleTheme() {
        const isDark = body.classList.contains("theme-dark");
        applyTheme(isDark ? "light" : "dark");
    }

    function restorePreferences() {
        const mode = localStorage.getItem(MODE_KEY) || "sidebar";
        applyMode(mode);

        const collapsed = localStorage.getItem(COLLAPSE_KEY) === "1";
        applyCollapse(collapsed);

        const theme = localStorage.getItem(THEME_KEY) || "light";
        applyTheme(theme);
    }

    modeToggle?.addEventListener("click", toggleMode);
    modeToggleTop?.addEventListener("click", toggleMode);
    themeToggleSide?.addEventListener("click", toggleTheme);
    themeToggleTop?.addEventListener("click", toggleTheme);
    sidebarCollapse?.addEventListener("click", toggleCollapse);
    sidebarCollapseTop?.addEventListener("click", toggleCollapse);

    sidebarToggle?.addEventListener("click", () => {
        if (body.classList.contains("sidebar-open")) closeSidebar();
        else openSidebar();
    });

    sidebarClose?.addEventListener("click", closeSidebar);
    sidebarBackdrop?.addEventListener("click", closeSidebar);

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeSidebar();
    });

    window.addEventListener("resize", () => {
        if (!isMobile()) closeSidebar();
        if (isMobile()) body.classList.remove("sidebar-collapsed");
        applyCollapse(body.classList.contains("sidebar-collapsed"));
    });

    function normalizeText(input) {
        return String(input || "")
            .toLocaleLowerCase("tr-TR")
            .replace(/\u0131/g, "i")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim();
    }

    function formatDateTR(date) {
        return date.toLocaleDateString("tr-TR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric"
        });
    }

    function parseIsoDateInput(isoDate) {
        const raw = String(isoDate || "").trim();
        const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (!m) return null;
        const y = Number(m[1]);
        const mo = Number(m[2]);
        const d = Number(m[3]);
        return new Date(y, mo - 1, d);
    }

    function getTodayIsoLocal() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const day = String(now.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }

    function toSafeHtml(text) {
        return String(text || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/\"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function createTaskItem(task, type = "all") {
        const wrapper = document.createElement("article");
        wrapper.className = `board-item ${type === "done" ? "board-item-done" : type === "open" ? "board-item-open" : ""}`.trim();

        const title = document.createElement("div");
        title.className = "board-item-title";
        title.innerHTML = `<strong>${toSafeHtml(task.title || "İsimsiz Görev")}</strong>`;

        const meta = document.createElement("div");
        meta.className = "board-item-meta";
        meta.textContent = `${task.time || "--:--"} | ${task.assignedTo || "Atama yok"}`;

        const sub = document.createElement("div");
        sub.className = "board-item-sub";
        sub.textContent = task.location || task.description || "Detay yok";

        wrapper.appendChild(title);
        wrapper.appendChild(meta);
        wrapper.appendChild(sub);
        return wrapper;
    }

    function renderTaskList(container, tasks, emptyText, type) {
        if (!container) return;

        container.innerHTML = "";
        if (!tasks.length) {
            const empty = document.createElement("div");
            empty.className = "board-item board-item-muted";
            empty.textContent = emptyText;
            container.appendChild(empty);
            return;
        }

        tasks.forEach((task) => {
            container.appendChild(createTaskItem(task, type));
        });
    }

    function parseTasksFromStatisticsHtml(html) {
        const doc = new DOMParser().parseFromString(html, "text/html");
        const table = doc.querySelector("table");
        if (!table) return [];

        const headerCells = [...table.querySelectorAll("thead th")].map((th) => normalizeText(th.textContent));
        const indexOf = (keys) => headerCells.findIndex((h) => keys.some((k) => h.includes(k)));

        const idxTitle = indexOf(["baslik"]);
        const idxTime = indexOf(["saat"]);
        const idxLocation = indexOf(["konum"]);
        const idxAssigned = indexOf(["atanan"]);
        const idxStatus = indexOf(["durum"]);
        const idxDesc = indexOf(["aciklama"]);

        return [...table.querySelectorAll("tbody tr")].map((row) => {
            const cells = [...row.querySelectorAll("td")].map((td) => td.textContent.trim());
            const pick = (idx) => (idx >= 0 ? cells[idx] || "" : "");

            return {
                title: pick(idxTitle),
                time: pick(idxTime),
                location: pick(idxLocation),
                assignedTo: pick(idxAssigned),
                status: pick(idxStatus),
                description: pick(idxDesc)
            };
        });
    }

    async function loadDailyPlan(targetDate) {
        const dateInput = document.getElementById("daily-plan-date");
        const allBox = document.getElementById("daily-plan-all");
        const openBox = document.getElementById("daily-plan-open");
        const doneBox = document.getElementById("daily-plan-done");
        const selectedBadge = document.getElementById("daily-plan-selected");

        if (!dateInput || !allBox || !openBox || !doneBox || !selectedBadge) return;

        const safeDate = targetDate || dateInput.value;
        if (!safeDate) return;

        const selectedDate = parseIsoDateInput(safeDate);
        selectedBadge.textContent = selectedDate ? formatDateTR(selectedDate) : safeDate;

        renderTaskList(allBox, [], "Takvim verisi yükleniyor...", "all");
        renderTaskList(openBox, [], "Takvim verisi yükleniyor...", "open");
        renderTaskList(doneBox, [], "Takvim verisi yükleniyor...", "done");

        try {
            const res = await fetch(`/Statistics/Details?date=${encodeURIComponent(safeDate)}`, {
                method: "GET",
                credentials: "same-origin"
            });

            if (!res.ok) throw new Error(`HTTP ${res.status}`);

            const html = await res.text();
            const tasks = parseTasksFromStatisticsHtml(html);

            const openTasks = tasks.filter((t) => !normalizeText(t.status).includes("tamam"));
            const doneTasks = tasks.filter((t) => normalizeText(t.status).includes("tamam"));

            renderTaskList(allBox, tasks, "Bu tarihte takvim görevi bulunamadı.", "all");
            renderTaskList(openBox, openTasks, "Bu tarihte devam eden görev yok.", "open");
            renderTaskList(doneBox, doneTasks, "Bu tarihte tamamlanan görev yok.", "done");
        } catch (err) {
            renderTaskList(allBox, [], "Takvim verisi alınamadı.", "all");
            renderTaskList(openBox, [], "Takvim verisi alınamadı.", "open");
            renderTaskList(doneBox, [], "Takvim verisi alınamadı.", "done");
            console.warn("Günlük plan panosu veri hatası:", err);
        }
    }

    function initDailyPlanBoard() {
        const dateInput = document.getElementById("daily-plan-date");
        const loadBtn = document.getElementById("daily-plan-load");
        if (!dateInput || !loadBtn) return;

        const todayIso = getTodayIsoLocal();
        if (!dateInput.value) dateInput.value = todayIso;

        loadBtn.addEventListener("click", () => {
            loadDailyPlan(dateInput.value);
        });

        dateInput.addEventListener("change", () => {
            loadDailyPlan(dateInput.value);
        });

        loadDailyPlan(dateInput.value || todayIso);
    }

    restorePreferences();
    initDailyPlanBoard();
})();

