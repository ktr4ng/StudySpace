/* ============================================================
   📔 JOURNAL MANAGER — Study Journal Feature
   Tracks completed/distracted sessions per day
   Supports photo upload + sticker decoration + caption
   Data stored in localStorage as 'playlistai_journal'
   ============================================================ */

const JournalManager = (() => {
  const STORAGE_KEY = "playlistai_journal";
  let currentYear = new Date().getFullYear();
  let currentMonth = new Date().getMonth(); // 0-indexed
  let selectedDate = null;
  let _data = {};
  let _calStickers = [];

  /* ── Data helpers ── */
  function load() {
    try {
      _data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {
      _data = {};
    }
  }
  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(_data));
    } catch (e) {
      console.warn("Journal save failed", e);
    }
  }
  function dateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  function isFutureDate(key) {
    const [y, m, d] = key.split("-").map(Number);
    const cellDate = new Date(y, m - 1, d);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return cellDate > today;
  }

  /* ── Auto-save session result (called by app.js) ── */
  function recordSession({
    subject,
    elapsed,
    interruptions,
    focusScore,
    plannedDuration,
  }) {
    load();
    const key = dateKey();
    const status =
      interruptions >= 3 || focusScore < 5 ? "distracted" : "completed";

    // Merge with existing (accumulate time if multiple sessions same day)
    const existing = _data[key] || {};
    _data[key] = {
      subject: subject || existing.subject || "—",
      elapsed: (existing.elapsed || 0) + (elapsed || 0),
      interruptions: (existing.interruptions || 0) + (interruptions || 0),
      focusScore: focusScore || existing.focusScore || 0,
      status,
      photo: existing.photo || null,
      caption: existing.caption || "",
      stickers: existing.stickers || [],
      savedAt: Date.now(),
    };
    save();
  }

  /* ── Calendar rendering ── */
  function renderCalendar() {
    load();
    const grid = document.getElementById("j-grid");
    if (!grid) return;

    const firstDay = new Date(currentYear, currentMonth, 1).getDay();
    const offset = (firstDay + 6) % 7; // Mon = 0
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const todayKey = dateKey();

    let html = "";

    // Empty cells before month starts
    for (let i = 0; i < offset; i++) {
      html += `<div class="j-cell j-cell-empty"></div>`;
    }

    // Day cells
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const entry = _data[key];
      const isToday = key === todayKey;
      const isSelected = key === selectedDate;
      const isFuture = isFutureDate(key);

      let cls = "j-cell";
      if (entry?.status === "completed") cls += " j-cell-completed";
      if (entry?.status === "distracted") cls += " j-cell-distracted";
      if (isToday) cls += " j-cell-today";
      if (isSelected) cls += " j-cell-selected";
      if (isFuture) cls += " j-cell-future";

      const thumb = entry?.photo
        ? `<div class="j-cell-thumb" style="background-image:url('${entry.photo}')"></div>`
        : "";

      const dot = entry ? `<div class="j-cell-dot"></div>` : "";
      const lockIcon = isFuture ? `<span class="j-cell-lock">🔒</span>` : "";

      html += `
        <div class="${cls}" data-date="${key}" onclick="JournalManager.openDay('${key}')">
          ${thumb}
          <span class="j-day-num">${d}</span>
          ${dot}
          ${lockIcon}
        </div>`;
    }

    grid.innerHTML = html;

    // Month label
    const MONTHS = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];
    const label = document.getElementById("j-month-label");
    if (label) label.textContent = `${MONTHS[currentMonth]} ${currentYear}`;

    updateStats();
  }

  /* ── Month stats ── */
  function updateStats() {
    load();
    const prefix = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}`;
    let totalSecs = 0,
      completedDays = 0,
      focusSum = 0,
      focusCount = 0;

    Object.entries(_data).forEach(([k, v]) => {
      if (!k.startsWith(prefix)) return;
      totalSecs += v.elapsed || 0;
      if (v.status === "completed") completedDays++;
      if (v.focusScore) {
        focusSum += v.focusScore;
        focusCount++;
      }
    });

    const totalMins = Math.round(totalSecs / 60);
    const hrs =
      totalMins >= 60
        ? `${Math.floor(totalMins / 60)}h${totalMins % 60 ? (totalMins % 60) + "m" : ""}`
        : `${totalMins}m`;

    setText("js-hours", hrs || "0m");
    setText("js-done", completedDays);
    setText("js-focus", focusCount ? (focusSum / focusCount).toFixed(1) : "—");
    setText("js-streak", calcStreak());
  }

  function calcStreak() {
    load();
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 365; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = dateKey(d);
      if (_data[key]?.status === "completed") streak++;
      else if (i > 0) break; // allow today to be in progress
    }
    return streak;
  }

  /* ── Open day detail ── */
  function openDay(key) {
    load();
    selectedDate = key;
    renderCalendar(); // re-render to update selected state

    const empty = document.getElementById("j-detail-empty");
    const content = document.getElementById("j-detail-content");
    if (!empty || !content) return;

    empty.classList.add("hidden");
    content.classList.remove("hidden");

    // Format date display
    const [y, m, d] = key.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d);
    const formatted = dateObj.toLocaleDateString("en-US", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    setText("j-detail-date", formatted);

    const entry = _data[key];
    const isFuture = isFutureDate(key);

    // Status badge
    const statusEl = document.getElementById("j-detail-status");
    if (statusEl) {
      if (isFuture) {
        statusEl.textContent = "🔒 Locked";
        statusEl.className = "j-detail-status j-status-none";
      } else if (!entry) {
        statusEl.textContent = "No Study";
        statusEl.className = "j-detail-status j-status-none";
      } else if (entry.status === "completed") {
        statusEl.textContent = "✅ Completed";
        statusEl.className = "j-detail-status j-status-completed";
      } else {
        statusEl.textContent = "⚠️ Distracted";
        statusEl.className = "j-detail-status j-status-distracted";
      }
    }

    // Session stats
    const statsEl = document.getElementById("j-session-stats");
    const noSessEl = document.getElementById("j-no-session");

    if (isFuture) {
      if (statsEl) statsEl.classList.add("hidden");
      if (noSessEl) noSessEl.classList.add("hidden");
    } else if (entry) {
      if (statsEl) statsEl.classList.remove("hidden");
      if (noSessEl) noSessEl.classList.add("hidden");

      const mins = Math.round((entry.elapsed || 0) / 60);
      const timeStr =
        mins >= 60
          ? `${Math.floor(mins / 60)}h${mins % 60 ? (mins % 60) + "m" : ""}`
          : `${mins}m`;

      setText("jd-subject", entry.subject || "—");
      setText("jd-time", timeStr || "—");
      setText("jd-focus", entry.focusScore ? entry.focusScore.toFixed(1) : "—");
      setText("jd-interrupts", entry.interruptions ?? "—");
    } else {
      if (statsEl) statsEl.classList.add("hidden");
      if (noSessEl) noSessEl.classList.remove("hidden");
    }

    // Photo/locked state
    const photoArea = document.getElementById("j-photo-area");
    const notesArea = document.getElementById("j-notes-section");
    const todoArea = document.getElementById("j-todo-section");
    const lockedDay = document.getElementById("j-locked-day");

    if (isFuture) {
      if (photoArea) photoArea.classList.add("hidden");
      if (notesArea) notesArea.classList.add("hidden");
      if (todoArea) todoArea.classList.add("hidden");
      if (lockedDay) lockedDay.classList.remove("hidden");
    } else {
      if (photoArea) photoArea.classList.remove("hidden");
      if (notesArea) notesArea.classList.remove("hidden");
      if (todoArea) todoArea.classList.remove("hidden");
      if (lockedDay) lockedDay.classList.add("hidden");
      renderPhoto(entry);
      renderNotes(entry);
      renderTodos(entry);
    }
  }

  /* ── Photo rendering ── */
  function renderPhoto(entry) {
    const placeholder = document.getElementById("j-photo-placeholder");
    const img = document.getElementById("j-photo-img");
    const removeBtn = document.getElementById("j-remove-photo");

    if (!placeholder || !img) return;

    if (entry?.photo) {
      placeholder.classList.add("hidden");
      img.classList.remove("hidden");
      img.src = entry.photo;
      if (removeBtn) removeBtn.classList.remove("hidden");
    } else {
      placeholder.classList.remove("hidden");
      img.classList.add("hidden");
      img.src = "";
      if (removeBtn) removeBtn.classList.add("hidden");
    }
  }

  /* ── Notes rendering ── */
  function renderNotes(entry) {
    const notesInput = document.getElementById("j-notes-input");
    if (notesInput) {
      notesInput.value = entry?.note || "";
    }
  }

  function saveNotes() {
    if (!selectedDate) return;
    load();
    if (!_data[selectedDate]) {
      // Create empty entry for this day
      _data[selectedDate] = {
        subject: "—",
        elapsed: 0,
        interruptions: 0,
        focusScore: 0,
        status: "none",
        photo: null,
        note: "",
      };
    }
    const entry = _data[selectedDate];
    const notesInput = document.getElementById("j-notes-input");
    if (notesInput) {
      entry.note = notesInput.value.trim();
    }
    save();
    if (typeof Toast !== "undefined") Toast.show("💾 Note saved!", "success");
  }

  /* ── Checklist (Todo) logic ── */
  function renderTodos(entry) {
    const list = document.getElementById("j-todo-list");
    if (!list) return;
    list.innerHTML = "";

    const tasks = entry?.tasks || [];
    if (tasks.length === 0) {
      list.innerHTML = `<li class="j-todo-empty">No tasks added yet</li>`;
      return;
    }

    tasks.forEach((task, idx) => {
      const li = document.createElement("li");
      li.className = "j-todo-item";
      if (task.completed) li.classList.add("completed");

      li.innerHTML = `
        <label class="j-todo-item-label">
          <input type="checkbox" class="j-todo-check" data-idx="${idx}" ${task.completed ? "checked" : ""} />
          <span>${task.text}</span>
        </label>
        <button class="j-todo-delete" data-idx="${idx}">×</button>
      `;

      // Toggle listener
      li.querySelector(".j-todo-check").addEventListener("change", (e) => {
        toggleTodo(idx, e.target.checked);
      });

      // Delete listener
      li.querySelector(".j-todo-delete").addEventListener("click", () => {
        deleteTodo(idx);
      });

      list.appendChild(li);
    });
  }

  function addTodo() {
    if (!selectedDate) return;
    const input = document.getElementById("j-todo-input");
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;

    load();
    if (!_data[selectedDate]) {
      _data[selectedDate] = {
        subject: "—",
        elapsed: 0,
        interruptions: 0,
        focusScore: 0,
        status: "none",
        photo: null,
        note: "",
        tasks: [],
      };
    }
    const entry = _data[selectedDate];
    if (!entry.tasks) entry.tasks = [];

    entry.tasks.push({ text, completed: false });
    save();
    input.value = "";
    renderTodos(entry);

    // Sync with session view if today is modified
    if (selectedDate === dateKey()) {
      renderSessionTodos();
    }
  }

  function toggleTodo(idx, completed) {
    if (!selectedDate) return;
    load();
    const entry = _data[selectedDate];
    if (entry?.tasks?.[idx]) {
      entry.tasks[idx].completed = completed;
      save();
    }
    // Sync with session view if today is modified
    if (selectedDate === dateKey()) {
      renderSessionTodos();
    }
  }

  function deleteTodo(idx) {
    if (!selectedDate) return;
    load();
    const entry = _data[selectedDate];
    if (entry?.tasks?.[idx]) {
      entry.tasks.splice(idx, 1);
      save();
      renderTodos(entry);
    }
    // Sync with session view if today is modified
    if (selectedDate === dateKey()) {
      renderSessionTodos();
    }
  }

  /* ── Session Todo Checklist logic ── */
  function renderSessionTodos() {
    const list = document.getElementById("session-todo-list");
    if (!list) return;
    list.innerHTML = "";

    const todayKey = dateKey();
    load();
    const entry = _data[todayKey];
    const tasks = entry?.tasks || [];

    if (tasks.length === 0) {
      list.innerHTML = `<li class="j-todo-empty">No tasks added yet</li>`;
      return;
    }

    tasks.forEach((task, idx) => {
      const li = document.createElement("li");
      li.className = "j-todo-item";
      if (task.completed) li.classList.add("completed");

      li.innerHTML = `
        <label class="j-todo-item-label">
          <input type="checkbox" class="j-todo-check" data-idx="${idx}" ${task.completed ? "checked" : ""} />
          <span>${task.text}</span>
        </label>
        <button class="j-todo-delete" data-idx="${idx}">×</button>
      `;

      // Toggle listener
      li.querySelector(".j-todo-check").addEventListener("change", (e) => {
        toggleSessionTodo(idx, e.target.checked);
      });

      // Delete listener
      li.querySelector(".j-todo-delete").addEventListener("click", () => {
        deleteSessionTodo(idx);
      });

      list.appendChild(li);
    });
  }

  function addSessionTodo() {
    const input = document.getElementById("session-todo-input");
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;

    const todayKey = dateKey();
    load();
    if (!_data[todayKey]) {
      _data[todayKey] = {
        subject: "—",
        elapsed: 0,
        interruptions: 0,
        focusScore: 0,
        status: "none",
        photo: null,
        note: "",
        tasks: [],
      };
    }
    const entry = _data[todayKey];
    if (!entry.tasks) entry.tasks = [];

    entry.tasks.push({ text, completed: false });
    save();
    input.value = "";
    renderSessionTodos();

    // Sync with journal view if today is open
    if (selectedDate === todayKey) {
      renderTodos(entry);
    }
  }

  function toggleSessionTodo(idx, completed) {
    const todayKey = dateKey();
    load();
    const entry = _data[todayKey];
    if (entry?.tasks?.[idx]) {
      entry.tasks[idx].completed = completed;
      save();
    }
    // Sync with journal view if today is open
    if (selectedDate === todayKey) {
      renderTodos(entry);
    }
  }

  function deleteSessionTodo(idx) {
    const todayKey = dateKey();
    load();
    const entry = _data[todayKey];
    if (entry?.tasks?.[idx]) {
      entry.tasks.splice(idx, 1);
      save();
      renderSessionTodos();
    }
    // Sync with journal view if today is open
    if (selectedDate === todayKey) {
      renderTodos(entry);
    }
  }

  /* ── Photo upload ── */
  function handlePhotoUpload(file) {
    if (!file || !selectedDate) return;

    // Show a loading feedback if desired (or rely on instant canvas resize)
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        // Resize to maximum 600px width/height to keep it lightweight for localStorage
        const MAX_WIDTH = 600;
        const MAX_HEIGHT = 600;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        // Convert to highly-compressed JPEG (0.7 quality) to reduce file size to ~30-50KB
        const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.7);

        load();
        if (!_data[selectedDate]) {
          _data[selectedDate] = {
            subject: "—",
            elapsed: 0,
            interruptions: 0,
            focusScore: 0,
            status: "none",
            stickers: [],
            caption: "",
          };
        }
        _data[selectedDate].photo = compressedDataUrl;
        save();
        openDay(selectedDate);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  /* ── Bind all events ── */
  function bindEvents() {
    // Month navigation
    document.getElementById("j-prev")?.addEventListener("click", () => {
      currentMonth--;
      if (currentMonth < 0) {
        currentMonth = 11;
        currentYear--;
      }
      selectedDate = null;
      renderCalendar();
      closeDetail();
    });
    document.getElementById("j-next")?.addEventListener("click", () => {
      currentMonth++;
      if (currentMonth > 11) {
        currentMonth = 0;
        currentYear++;
      }
      selectedDate = null;
      renderCalendar();
      closeDetail();
    });

    // Close detail panel
    document.getElementById("j-close-detail")?.addEventListener("click", () => {
      selectedDate = null;
      closeDetail();
      renderCalendar();
    });

    // File upload
    const fileInput = document.getElementById("j-file-input");
    fileInput?.addEventListener("change", (e) =>
      handlePhotoUpload(e.target.files?.[0]),
    );

    // Remove photo
    document.getElementById("j-remove-photo")?.addEventListener("click", () => {
      if (!selectedDate) return;
      load();
      if (_data[selectedDate]) {
        _data[selectedDate].photo = null;
        save();
      }
      openDay(selectedDate);
    });
    // Calendar sticker palette
    document
      .getElementById("j-calendar-sticker-palette")
      ?.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-sticker]");
        if (btn) addCalendarSticker(btn.dataset.sticker);
      });

    // Save notes
    document
      .getElementById("j-save-notes")
      ?.addEventListener("click", saveNotes);

    // Session todo actions
    document
      .getElementById("session-todo-add")
      ?.addEventListener("click", addSessionTodo);
    document
      .getElementById("session-todo-input")
      ?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") addSessionTodo();
      });

    // Todo actions
    document.getElementById("j-todo-add")?.addEventListener("click", addTodo);
    document
      .getElementById("j-todo-input")
      ?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") addTodo();
      });
  }

  function closeDetail() {
    document.getElementById("j-detail-empty")?.classList.remove("hidden");
    document.getElementById("j-detail-content")?.classList.add("hidden");
  }

  /* ── Calendar Scrapbook stickers logic ── */
  function loadCalendarStickers() {
    try {
      _calStickers = JSON.parse(
        localStorage.getItem("playlistai_calendar_stickers") || "[]",
      );
    } catch {
      _calStickers = [];
    }
  }

  function saveCalendarStickers() {
    try {
      localStorage.setItem(
        "playlistai_calendar_stickers",
        JSON.stringify(_calStickers),
      );
    } catch (e) {
      console.warn("Calendar stickers save failed", e);
    }
  }

  function renderCalendarStickers() {
    loadCalendarStickers();
    const layer = document.getElementById("j-calendar-stickers-layer");
    if (!layer) return;
    layer.innerHTML = "";

    _calStickers.forEach((s, i) => {
      const el = document.createElement("div");
      el.className = "j-sticker-placed";
      el.style.left = s.x + "%";
      el.style.top = s.y + "%";
      el.style.zIndex = "20"; // Make sure it sits above calendar cells (which have z-index 10)
      el.innerHTML = `<span class="j-sticker-emoji">${s.emoji}</span><button class="j-sticker-delete" title="Xoá">×</button>`;

      el.querySelector(".j-sticker-delete").addEventListener("click", (e) => {
        e.stopPropagation();
        removeCalendarSticker(i);
      });

      el.addEventListener("mousedown", (e) =>
        startCalendarDrag(e, el, i, layer),
      );
      el.addEventListener(
        "touchstart",
        (e) => startCalendarDrag(e, el, i, layer),
        { passive: true },
      );

      layer.appendChild(el);
    });
  }

  function startCalendarDrag(e, el, idx, layer) {
    if (e.target.classList.contains("j-sticker-delete")) return;
    const isTouch = e.type === "touchstart";
    const rect = layer.getBoundingClientRect();

    const getXY = (src) => ({
      x: Math.min(
        Math.max(((src.clientX - rect.left) / rect.width) * 100, 1),
        99,
      ),
      y: Math.min(
        Math.max(((src.clientY - rect.top) / rect.height) * 100, 1),
        99,
      ),
    });

    el.style.cursor = "grabbing";
    el.style.zIndex = "199";
    el.style.transition = "none";
    el.style.transform = "scale(1.25)";

    const onMove = (ev) => {
      ev.preventDefault();
      const src = isTouch ? ev.touches[0] : ev;
      const { x, y } = getXY(src);
      el.style.left = x + "%";
      el.style.top = y + "%";
    };

    const onUp = (ev) => {
      const src = isTouch
        ? ev.changedTouches[0] || { clientX: 0, clientY: 0 }
        : ev;
      const { x, y } = getXY(src);

      loadCalendarStickers();
      if (_calStickers[idx]) {
        _calStickers[idx].x = x;
        _calStickers[idx].y = y;
        saveCalendarStickers();
      }

      el.style.cursor = "grab";
      el.style.zIndex = "20";
      el.style.transition = "";
      el.style.transform = "";

      document.removeEventListener(isTouch ? "touchmove" : "mousemove", onMove);
      document.removeEventListener(isTouch ? "touchend" : "mouseup", onUp);
    };

    document.addEventListener(isTouch ? "touchmove" : "mousemove", onMove, {
      passive: false,
    });
    document.addEventListener(isTouch ? "touchend" : "mouseup", onUp);
  }

  function addCalendarSticker(emoji) {
    loadCalendarStickers();
    const count = _calStickers.length;
    _calStickers.push({
      emoji,
      x: 35 + ((count * 4 + Math.random() * 8) % 30), // spawn near center of the calendar card
      y: 35 + ((count * 4 + Math.random() * 8) % 30),
    });
    saveCalendarStickers();
    renderCalendarStickers();
  }

  function removeCalendarSticker(idx) {
    loadCalendarStickers();
    _calStickers.splice(idx, 1);
    saveCalendarStickers();
    renderCalendarStickers();
  }

  /* ── Init ── */
  function init() {
    load();
    // One-time cleanup for July 26, 2026 photo requested by user
    if (_data["2026-07-26"]) {
      delete _data["2026-07-26"];
      save();
    }
    renderCalendar();
    renderCalendarStickers(); // Load and display calendar scrapbook stickers
    renderSessionTodos(); // Load and display today's session checklist tasks
    bindEvents();
  }

  /* ── Public API ── */
  return { init, recordSession, renderCalendar, openDay };
})();

// Helper to set text safely
function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}
