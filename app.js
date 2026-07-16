/* ============================================================
   PlaylistAI – Adaptive Study Music Assistant
   app.js — Complete Application Logic
   ============================================================ */

"use strict";

// ════════════════════════════════════════════════════════════
// 1. CONSTANTS & CONFIG
// ════════════════════════════════════════════════════════════

const STORAGE_KEY = "playlistai_sessions";
const STREAK_KEY = "playlistai_streak";

const RADIO_STATIONS = {
  defcon: {
    name: "DEF CON Radio",
    url: "https://ice1.somafm.com/defcon-128-mp3",
  }, // chill/ambient
  groovesalad: {
    name: "Groove Salad",
    url: "https://ice1.somafm.com/groovesalad-128-mp3",
  }, // ambient/chillout
  secretagent: {
    name: "Secret Agent",
    url: "https://ice1.somafm.com/secretagent-128-mp3",
  }, // upbeat/spy
  dronezone: {
    name: "Drone Zone",
    url: "https://ice1.somafm.com/dronezone-128-mp3",
  }, // deep ambient
  cliqhop: {
    name: "cliqhop idm",
    url: "https://ice1.somafm.com/cliqhop-128-mp3",
  }, // blips/bleeps/idm
};

const RADIO_PLAYLISTS = {
  "deep-coding": {
    warmup: "groovesalad",
    deepFocus: "dronezone",
    finalSprint: "defcon",
  },
  "exam-survival": {
    warmup: "groovesalad",
    deepFocus: "dronezone",
    finalSprint: "secretagent",
  },
  "creative-design": {
    warmup: "defcon",
    deepFocus: "dronezone",
    finalSprint: "groovesalad",
  },
  "reading-research": {
    warmup: "dronezone",
    deepFocus: "dronezone",
    finalSprint: "groovesalad",
  },
  "energy-boost": {
    warmup: "secretagent",
    deepFocus: "cliqhop",
    finalSprint: "defcon",
  },
  "language-immersion": {
    warmup: "groovesalad",
    deepFocus: "dronezone",
    finalSprint: "groovesalad",
  },
};

/** Study mode definitions */
const STUDY_MODES = {
  "deep-coding": {
    name: "Deep Coding Mode",
    emoji: "💻",
    genre: "Lo-fi Hip Hop",
    energy: "Low-Medium",
    bpm: "70-90 BPM",
    description:
      "Perfect for focused coding. Beats that keep your mind in flow without distraction.",
    strategy:
      "Pomodoro Technique — 25 min focus, 5 min break. Keep one task open at a time. No notifications.",
    phaseGenres: {
      warmup: "Chill Lo-fi",
      deepFocus: "Instrumental Beats",
      finalSprint: "Lo-fi Upbeat",
    },
  },
  "exam-survival": {
    name: "Exam Survival Mode",
    emoji: "📚",
    genre: "Classical / Instrumental",
    energy: "Medium-High",
    bpm: "80-110 BPM",
    description:
      "High-stakes studying with proven focus-enhancing classical tracks.",
    strategy:
      "Cornell Note Method — review every 20 min. No phone. Read summaries before deep dives.",
    phaseGenres: {
      warmup: "Soft Classical",
      deepFocus: "Piano Instrumental",
      finalSprint: "Epic Orchestral",
    },
  },
  "creative-design": {
    name: "Creative Design Flow",
    emoji: "🎨",
    genre: "Ambient / Chillwave",
    energy: "Medium",
    bpm: "75-95 BPM",
    description:
      "Inspiring ambient soundscapes to spark creativity and maintain artistic flow state.",
    strategy:
      "The 5-Minute Sketch rule — prototype fast, iterate faster. No perfectionism in Round 1.",
    phaseGenres: {
      warmup: "Ambient Chill",
      deepFocus: "Deep Ambient",
      finalSprint: "Upbeat Chillwave",
    },
  },
  "reading-research": {
    name: "Reading & Research Session",
    emoji: "📖",
    genre: "Classical / Jazz Café",
    energy: "Low",
    bpm: "60-80 BPM",
    description:
      "Soft, unobtrusive music for deep reading and comprehensive academic research.",
    strategy:
      "SQ3R Method — Survey, Question, Read, Recite, Review. Take notes in your own words.",
    phaseGenres: {
      warmup: "Soft Jazz",
      deepFocus: "Quiet Classical",
      finalSprint: "Study Jazz",
    },
  },
  "energy-boost": {
    name: "Energy Boost Session",
    emoji: "⚡",
    genre: "Upbeat Electronic",
    energy: "High",
    bpm: "100-130 BPM",
    description:
      "High-energy beats to fight fatigue and keep you pushing through tiredness.",
    strategy:
      "Micro-goal technique — set goals for every 10 minutes. Stand up & walk every 30 min.",
    phaseGenres: {
      warmup: "Upbeat Lo-fi",
      deepFocus: "Electronic Focus",
      finalSprint: "High Energy EDM",
    },
  },
  "language-immersion": {
    name: "Language Immersion Mode",
    emoji: "🌍",
    genre: "World Music / Ambient",
    energy: "Low-Medium",
    bpm: "70-90 BPM",
    description:
      "Culturally resonant ambient music to enhance language retention and immersion.",
    strategy:
      "Spaced repetition with Anki. Read out loud. Speak to yourself in your target language.",
    phaseGenres: {
      warmup: "World Ambient",
      deepFocus: "Calm Lo-fi",
      finalSprint: "Global Beats",
    },
  },
};

const PHASE_CONFIG = {
  warmup: {
    name: "🌅 Warm Up",
    shortName: "Warm Up",
    icon: "🌅",
    range: [0, 0.3],
    description:
      "Calm, lower BPM music to ease your mind into study flow state.",
    next: "Deep Focus starts at 30%",
  },
  deepFocus: {
    name: "🧠 Deep Focus",
    shortName: "Deep Focus",
    icon: "🧠",
    range: [0.3, 0.8],
    description:
      "Pure instrumental tracks — distraction-free audio for maximum concentration.",
    next: "Final Sprint starts at 80%",
  },
  finalSprint: {
    name: "⚡ Final Sprint",
    shortName: "Final Sprint",
    icon: "⚡",
    range: [0.8, 1.0],
    description:
      "Higher energy music with a motivation boost to carry you across the finish line!",
    next: "You've almost made it! 💪",
  },
};

const CHART_COLORS = [
  "rgba(124,58,237,0.8)",
  "rgba(6,182,212,0.8)",
  "rgba(245,158,11,0.8)",
  "rgba(16,185,129,0.8)",
  "rgba(244,63,94,0.8)",
  "rgba(249,115,22,0.8)",
];

// ════════════════════════════════════════════════════════════
// 2. STATE
// ════════════════════════════════════════════════════════════

const State = {
  // Setup
  subject: "",
  duration: 60, // minutes
  mood: "",
  focusLevel: 5,
  urgency: "",
  currentStep: 1,

  // Session
  sessionActive: false,
  sessionPaused: false,
  sessionStart: null,
  sessionElapsed: 0, // seconds elapsed
  sessionTimer: null,
  interruptions: 0,
  currentPhase: "warmup",
  recommendation: null,

  // Dashboard
  sessions: [],
  streak: { current: 0, last: null, longest: 0 },

  // Charts
  charts: {},
};

// ════════════════════════════════════════════════════════════
// 3. STORAGE MODULE
// ════════════════════════════════════════════════════════════

const Storage = {
  loadSessions() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      State.sessions = raw ? JSON.parse(raw) : [];
    } catch {
      State.sessions = [];
    }
  },
  saveSessions() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(State.sessions));
  },
  loadStreak() {
    try {
      const raw = localStorage.getItem(STREAK_KEY);
      State.streak = raw
        ? JSON.parse(raw)
        : { current: 0, last: null, longest: 0 };
    } catch {
      State.streak = { current: 0, last: null, longest: 0 };
    }
  },
  saveStreak() {
    localStorage.setItem(STREAK_KEY, JSON.stringify(State.streak));
  },
  addSession(session) {
    State.sessions.unshift(session);
    if (State.sessions.length > 100) State.sessions.pop();
    this.saveSessions();
    this.updateStreak();
  },
  updateStreak() {
    const today = new Date().toDateString();
    if (State.streak.last === today) return;
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    if (State.streak.last === yesterday) {
      State.streak.current++;
    } else {
      State.streak.current = 1;
    }
    State.streak.last = today;
    State.streak.longest = Math.max(State.streak.longest, State.streak.current);
    this.saveStreak();
  },
  clearAll() {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(STREAK_KEY);
    State.sessions = [];
    State.streak = { current: 0, last: null, longest: 0 };
  },
};

// ════════════════════════════════════════════════════════════
// 4. AI ENGINE
// ════════════════════════════════════════════════════════════

const AIEngine = {
  categorizeSubject(subject) {
    const s = subject.toLowerCase();
    if (
      /\b(code|coding|program|algorithm|data structure|computer|software|javascript|python|java|c\+\+|html|css|web|app|develop|engineer|machine learning|ml|ai|neural|database|sql|api)\b/.test(
        s,
      )
    )
      return "technical";
    if (
      /\b(art|design|creative|sketch|draw|paint|graphic|ux|ui|prototype|figma|illustrat|photoshop|animation|3d|model|logo|branding|color|typography)\b/.test(
        s,
      )
    )
      return "creative";
    if (
      /\b(history|literature|essay|writing|english|philosophy|social|political|psychology|sociology|anthropology|cultural|humanities|rhetoric|poem|novel|drama)\b/.test(
        s,
      )
    )
      return "humanities";
    if (
      /\b(science|biology|chemistry|physics|lab|research|experiment|medicine|anatomy|organic|genetics|ecology|astro|quantum|thermodynamics|calculus|statistics)\b/.test(
        s,
      )
    )
      return "science";
    if (
      /\b(spanish|french|japanese|chinese|korean|german|italian|portuguese|arabic|russian|language|grammar|vocabulary|fluent|foreign|translate|lingua)\b/.test(
        s,
      )
    )
      return "language";
    if (
      /\b(math|mathematics|algebra|geometry|trigonometry|calculus|differential|integral|linear|discrete|probability|number|equation|formula|proof)\b/.test(
        s,
      )
    )
      return "math";
    return "general";
  },

  selectMode(category, mood, focusLevel, urgency) {
    if (urgency === "critical") return "exam-survival";
    if (urgency === "high" && (mood === "stressed" || mood === "anxious"))
      return "exam-survival";
    if (mood === "tired" || mood === "distracted") return "energy-boost";
    if (category === "creative") return "creative-design";
    if (category === "technical" || category === "math") {
      return focusLevel >= 5 ? "deep-coding" : "energy-boost";
    }
    if (category === "humanities") return "reading-research";
    if (category === "language") return "language-immersion";
    if (category === "science")
      return focusLevel >= 6 ? "deep-coding" : "reading-research";
    // General fallbacks
    if (mood === "energetic" || mood === "motivated") return "deep-coding";
    if (mood === "calm" || mood === "happy") return "reading-research";
    return "deep-coding";
  },

  calcFocusScore(focusLevel, mood, urgency) {
    let score = focusLevel;
    const moodBoosts = {
      motivated: 1.2,
      energetic: 0.8,
      happy: 0.5,
      calm: 0.3,
    };
    const moodPenalties = {
      tired: -1.5,
      distracted: -1.2,
      stressed: -0.8,
      anxious: -0.5,
    };
    const urgencyMods = { critical: 0.5, high: 0.3, medium: 0, low: -0.2 };
    score += moodBoosts[mood] || 0;
    score += moodPenalties[mood] || 0;
    score += urgencyMods[urgency] || 0;
    return Math.min(10, Math.max(1, Math.round(score * 10) / 10));
  },

  generateTitle(modeKey, subject) {
    const titles = {
      "deep-coding": [
        "Midnight Code Sessions",
        "Terminal Thoughts",
        "Algorithmic Dreams",
        "Stack Overflow Beats",
        "Debug & Flow",
      ],
      "exam-survival": [
        "Last Minute Legends",
        "Survival Mode: ON",
        "Crunch Time Classics",
        "Knowledge Sprint",
        "Exam Warrior",
      ],
      "creative-design": [
        "Pixel Dreams",
        "Color Theory Vibes",
        "UX in Motion",
        "Design Thinking Flow",
        "Creative Frequency",
      ],
      "reading-research": [
        "Page Turner Mix",
        "Library Ambiance",
        "Knowledge Quest",
        "Chapter by Chapter",
        "Research Mode",
      ],
      "energy-boost": [
        "Rise & Grind",
        "Second Wind",
        "Caffeinated Focus",
        "Power Through",
        "No Sleep Til Done",
      ],
      "language-immersion": [
        "Linguistic Journey",
        "World Beats Focus",
        "Polyglot Sessions",
        "Cultural Immersion",
        "Fluency Flow",
      ],
    };
    const opts = titles[modeKey] || titles["deep-coding"];
    return opts[Math.floor(Math.random() * opts.length)];
  },

  generate(inputs) {
    const { subject, duration, mood, focusLevel, urgency } = inputs;
    const category = this.categorizeSubject(subject);
    const modeKey = this.selectMode(category, mood, focusLevel, urgency);
    const mode = STUDY_MODES[modeKey];
    const focusScore = this.calcFocusScore(focusLevel, mood, urgency);
    const productivity = Math.round((focusScore / 10) * 85 + 10);
    const title = this.generateTitle(modeKey, subject);
    return {
      modeKey,
      mode,
      focusScore,
      productivity,
      title,
      category,
      duration,
    };
  },
};

// ════════════════════════════════════════════════════════════
// 5. MUSIC PLAYER  (YouTube IFrame API)
// ════════════════════════════════════════════════════════════

const MusicPlayer = {
  audio: null,
  volume: 75,
  isPlaying: false,
  currentStationId: null,
  stationsQueue: [],

  init() {
    this.audio = $("radio-audio");
    if (!this.audio) return;

    this.audio.volume = this.volume / 100;

    // Audio event listeners
    this.audio.addEventListener("play", () => this._onStateChange(true));
    this.audio.addEventListener("pause", () => this._onStateChange(false));
    this.audio.addEventListener("error", (e) => this._onError(e));
  },

  _onStateChange(playing) {
    this.isPlaying = playing;
    const btn = $("yt-playpause");
    if (btn) btn.textContent = this.isPlaying ? "⏸" : "▶";

    // Sync equalizer animation
    const eq = document.querySelector(".equalizer");
    if (eq) eq.classList.toggle("paused", !this.isPlaying);

    // Sync radio visualizer
    const rviz = $("radio-viz");
    if (rviz) rviz.classList.toggle("playing", this.isPlaying);

    // Update live badge
    const dot = $("rsb-dot");
    if (dot) dot.style.background = this.isPlaying ? "#10b981" : "#ef4444";
  },

  _onError(e) {
    console.warn("Audio error:", e);
    const text = $("rsb-text");
    if (text) text.textContent = "Error loading stream. Retrying...";
    // Auto retry or skip could be added here
  },

  _refreshTitle() {
    if (!this.currentStationId) return;
    const st = RADIO_STATIONS[this.currentStationId];
    if (st) {
      setText("rsc-name", st.name);
      setText("rsc-genre", "SomaFM Stream");
      setText("rsb-text", `Playing: ${st.name}`);
    }
  },

  loadQueue(stationId) {
    // If it's an array (from old yt code), take the first one or just use it directly
    if (Array.isArray(stationId)) stationId = stationId[0];
    if (!stationId) stationId = "groovesalad";

    // If it's the same station, don't restart unless paused
    if (this.currentStationId === stationId) {
      if (!this.isPlaying) this.play();
      return;
    }

    this.currentStationId = stationId;
    this._doLoad(stationId);
  },

  _doLoad(stationId) {
    if (!this.audio) this.init();
    const st = RADIO_STATIONS[stationId];
    if (!st || !this.audio) return;

    this.audio.src = st.url;
    this.audio.load();
    this.play();
    this._refreshTitle();
  },

  play() {
    try {
      this.audio?.play();
    } catch (e) {
      console.warn(e);
    }
  },
  pause() {
    try {
      this.audio?.pause();
    } catch (e) {
      console.warn(e);
    }
  },

  // Next/Prev can switch between available SomaFM stations
  next() {
    const keys = Object.keys(RADIO_STATIONS);
    const idx = keys.indexOf(this.currentStationId);
    if (idx >= 0) this.loadQueue(keys[(idx + 1) % keys.length]);
  },
  prev() {
    const keys = Object.keys(RADIO_STATIONS);
    const idx = keys.indexOf(this.currentStationId);
    if (idx >= 0) this.loadQueue(keys[(idx - 1 + keys.length) % keys.length]);
  },

  toggle() {
    this.isPlaying ? this.pause() : this.play();
  },

  setVolume(v) {
    this.volume = Math.max(0, Math.min(100, v));
    if (this.audio) this.audio.volume = this.volume / 100;

    const icon = $("yt-vol-icon");
    if (icon)
      icon.textContent =
        this.volume === 0 ? "🔇" : this.volume < 40 ? "🔉" : "🔊";
    setText("yt-vol-val", `${this.volume}%`);
  },
};

// Initialize MusicPlayer directly since we don't wait for YT API anymore
document.addEventListener("DOMContentLoaded", () => MusicPlayer.init());

// ════════════════════════════════════════════════════════════
// 5. SESSION TRACKER
// ════════════════════════════════════════════════════════════

const SessionTracker = {
  start(recommendation) {
    State.recommendation = recommendation;
    State.sessionActive = true;
    State.sessionPaused = false;
    State.sessionStart = Date.now();
    State.sessionElapsed = 0;
    State.interruptions = 0;
    State.currentPhase = "warmup";

    // Request system notification permission
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().catch((err) =>
        console.log("Notification permission request denied:", err),
      );
    }

    this._loadPlayer("warmup");
    this._bindVisibility();

    State.sessionTimer = setInterval(() => this._tick(), 1000);
    UI.showView("session");
    FloatingPlayer.show();
    Toast.show("🚀 Session started! Good luck!", "success");
    UI.updatePhaseUI("warmup");
    UI.updateSessionStats();
  },

  _tick() {
    if (State.sessionPaused || !State.sessionActive) return;
    State.sessionElapsed++;
    const totalSecs = State.duration * 60;
    const progress = State.sessionElapsed / totalSecs;
    const newPhase = this._getPhase(progress);

    if (newPhase !== State.currentPhase) {
      State.currentPhase = newPhase;
      this._loadPlayer(newPhase);
      UI.updatePhaseUI(newPhase);
      Toast.show(`${PHASE_CONFIG[newPhase].name} — Music Updated!`, "info");
    }

    UI.updateSessionStats();
    FloatingPlayer.update();

    if (progress >= 1) {
      this.end(true);
    }
  },

  _getPhase(progress) {
    if (progress < 0.3) return "warmup";
    if (progress < 0.8) return "deepFocus";
    return "finalSprint";
  },

  _loadPlayer(phase) {
    const modeKey = State.recommendation?.modeKey || "deep-coding";
    const videos = RADIO_PLAYLISTS[modeKey]?.[phase] || "groovesalad";
    MusicPlayer.loadQueue(videos);
    // Update playlist switcher buttons
    document.querySelectorAll(".ps-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.phase === phase);
    });
  },

  switchPhase(phase) {
    State.currentPhase = phase;
    this._loadPlayer(phase);
    UI.updatePhaseUI(phase);
    Toast.show(`Switched to ${PHASE_CONFIG[phase].shortName} playlist`, "info");
  },

  pause() {
    State.sessionPaused = true;
    const eq = document.querySelector(".equalizer");
    if (eq) eq.classList.add("paused");
    const vizFp = document.querySelector(".fp-viz");
    if (vizFp)
      Array.from(vizFp.children).forEach(
        (s) => (s.style.animationPlayState = "paused"),
      );
    $("btn-pause-session").innerHTML = `
      <svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clip-rule="evenodd"/></svg>
      Resume
    `;
    Toast.show("⏸ Session paused", "warning");
  },

  resume() {
    State.sessionPaused = false;
    const eq = document.querySelector(".equalizer");
    if (eq) eq.classList.remove("paused");
    const vizFp = document.querySelector(".fp-viz");
    if (vizFp)
      Array.from(vizFp.children).forEach(
        (s) => (s.style.animationPlayState = ""),
      );
    $("btn-pause-session").innerHTML = `
      <svg viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clip-rule="evenodd"/></svg>
      Pause
    `;
    Toast.show("▶️ Session resumed", "success");
  },

  togglePause() {
    if (State.sessionPaused) this.resume();
    else this.pause();
  },

  end(completed = false) {
    if (!State.sessionActive) return;
    clearInterval(State.sessionTimer);
    document.removeEventListener("visibilitychange", this._onVisibility);

    const totalSecs = State.duration * 60;
    const completionRate = Math.min(1, State.sessionElapsed / totalSecs);
    const actualMins = Math.round(State.sessionElapsed / 60);

    const session = {
      id: Date.now(),
      date: new Date().toISOString(),
      subject: State.subject,
      modeKey: State.recommendation?.modeKey || "deep-coding",
      mode: State.recommendation?.mode?.name || "Deep Coding Mode",
      genre: State.recommendation?.mode?.genre || "Lo-fi Hip Hop",
      emoji: State.recommendation?.mode?.emoji || "💻",
      plannedMins: State.duration,
      actualMins,
      focusScore: State.recommendation?.focusScore || 5,
      interruptions: State.interruptions,
      completionRate: Math.round(completionRate * 100),
      mood: State.mood,
      urgency: State.urgency,
    };

    Storage.addSession(session);

    State.sessionActive = false;
    State.sessionPaused = false;
    State.sessionElapsed = 0;

    FloatingPlayer.hide();

    // Show complete modal
    CompleteModal.show(session);
  },

  _onVisibility: null,
  _bindVisibility() {
    this._onVisibility = () => {
      if (document.hidden && State.sessionActive && !State.sessionPaused) {
        State.interruptions++;
        UI.updateSessionStats();
        Toast.show("⚠️ Interruption detected! Stay focused.", "warning");

        // Show native system notification if permitted
        if ("Notification" in window && Notification.permission === "granted") {
          try {
            new Notification("⚠️ Unfocused detected!", {
              body: "Get back to studying, bestie! Keep your streak alive! 🌸",
              tag: "playlistai-focus-warning",
              requireInteraction: false,
            });
          } catch (e) {
            console.error("Failed to trigger native notification:", e);
          }
        }

        // Play warning chime sound
        this.playInterruptionBell();
      }
    };
    document.addEventListener("visibilitychange", this._onVisibility);
  },

  playInterruptionBell() {
    try {
      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const audioCtx = new AudioContextClass();

      const playTone = (frequency, startTime, duration, volume) => {
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        osc.type = "sine";
        osc.frequency.setValueAtTime(frequency, startTime);

        gainNode.gain.setValueAtTime(volume, startTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

        osc.start(startTime);
        osc.stop(startTime + duration);
      };

      const now = audioCtx.currentTime;
      // Synthesize a pleasant but noticeable bell chime major triad (E5 -> G5 -> B5)
      playTone(659.25, now, 0.8, 0.2); // E5
      playTone(783.99, now + 0.12, 1.0, 0.15); // G5
      playTone(987.77, now + 0.24, 1.2, 0.1); // B5
    } catch (e) {
      console.warn("Failed to play synthesized chime:", e);
    }
  },
};

// ════════════════════════════════════════════════════════════
// 6. UI MODULE
// ════════════════════════════════════════════════════════════

const UI = {
  showView(viewName) {
    document
      .querySelectorAll(".view")
      .forEach((v) => v.classList.remove("view-active"));
    document
      .querySelectorAll(".nav-btn")
      .forEach((b) => b.classList.remove("active"));
    const view = $(`view-${viewName}`);
    const btn = $(`nav-${viewName}`);
    if (view) {
      view.classList.add("view-active");
    }
    if (btn) {
      btn.classList.add("active");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  },

  goToStep(step) {
    const current = State.currentStep;
    document.querySelectorAll(".form-step").forEach((s) => {
      s.classList.remove("active");
      s.setAttribute("aria-hidden", "true");
    });
    document.querySelectorAll(".step-item").forEach((s) => {
      const n = parseInt(s.dataset.step);
      s.classList.remove("active", "done");
      if (n === step) s.classList.add("active");
      if (n < step) s.classList.add("done");
    });
    const stepEl = $(`step-${step}`);
    if (stepEl) {
      stepEl.classList.add("active");
      stepEl.removeAttribute("aria-hidden");
    }
    // Animate step lines
    document.querySelectorAll(".step-line").forEach((line, i) => {
      if (i + 2 <= step) line.classList.add("active");
      else line.classList.remove("active");
    });
    State.currentStep = step;
  },

  updatePhaseUI(phase) {
    const cfg = PHASE_CONFIG[phase];
    // Phase steps
    document.querySelectorAll(".phase-step").forEach((s) => {
      s.classList.remove("active", "done");
    });
    const phaseMap = {
      warmup: "ps-warmup",
      deepFocus: "ps-deepfocus",
      finalSprint: "ps-sprint",
    };
    const phaseOrder = ["warmup", "deepFocus", "finalSprint"];
    const idx = phaseOrder.indexOf(phase);
    phaseOrder.forEach((p, i) => {
      const el = $(phaseMap[p]);
      if (!el) return;
      if (i < idx) el.classList.add("done");
      if (i === idx) el.classList.add("active");
    });

    // Phase progress lines
    const line1 = $("phase-line-1");
    const line2 = $("phase-line-2");
    if (phase === "deepFocus") {
      if (line1) line1.style.width = "100%";
    }
    if (phase === "finalSprint") {
      if (line1) line1.style.width = "100%";
      if (line2) line2.style.width = "100%";
    }

    // Phase info card
    setText("pic-phase", cfg.name);
    setText("pic-desc", cfg.description);
    setText("pic-next", cfg.next);

    // Music visualizer phase info
    setText("pmi-phase", cfg.name);
    setText("pmi-desc", cfg.description);

    // Floating player
    setText("fp-phase", cfg.name);
  },

  updateSessionStats() {
    if (!State.sessionActive) return;
    const totalSecs = State.duration * 60;
    const elapsed = State.sessionElapsed;
    const progress = Math.min(1, elapsed / totalSecs);
    const remaining = totalSecs - elapsed;
    const focusScore = State.recommendation?.focusScore ?? 5;

    // Timer display
    setText("session-timer", formatTime(elapsed));
    setText("session-duration-label", `of ${formatTime(totalSecs)}`);

    // Ring fill
    const ring = $("timer-ring-fill");
    if (ring) {
      const circ = 364;
      ring.style.strokeDashoffset = circ - circ * progress;
    }

    // Overall progress bar
    const bar = $("overall-bar");
    if (bar) bar.style.width = `${progress * 100}%`;

    // Stats mini
    setText("stat-focus", `${focusScore}/10`);
    setText("stat-completion", `${Math.round(progress * 100)}%`);
    setText("stat-interruptions", State.interruptions);
    setText("stat-remaining", formatTime(Math.max(0, remaining)));

    // Floating player timer
    setText("fp-timer", formatTime(elapsed));
    const fpFill = $("fp-progress-fill");
    if (fpFill) fpFill.style.width = `${progress * 100}%`;
  },

  populateSessionView(rec) {
    const { mode, modeKey, focusScore, title } = rec;
    setText("session-mode-badge", `${mode.emoji} ${mode.name}`);
    setText("session-genre-pill", mode.genre);
    setText("strategy-text", mode.strategy);
    setText("stat-focus", `${focusScore}/10`);
    setText("session-duration-label", `of ${formatTime(State.duration * 60)}`);

    // Set artwork gradient based on mode
    const artColors = {
      "deep-coding": ["#7c3aed", "#06b6d4"],
      "exam-survival": ["#dc2626", "#f59e0b"],
      "creative-design": ["#f59e0b", "#10b981"],
      "reading-research": ["#6366f1", "#8b5cf6"],
      "energy-boost": ["#ef4444", "#f97316"],
      "language-immersion": ["#06b6d4", "#10b981"],
    };
    const colors = artColors[modeKey] || ["#7c3aed", "#06b6d4"];
    const artwork = document.querySelector(".artwork-bg");
    if (artwork)
      artwork.style.background = `linear-gradient(135deg, ${colors[0]}, ${colors[1]})`;
    const artIcon = document.querySelector(".artwork-icon");
    if (artIcon) artIcon.textContent = mode.emoji;

    // Floating player mode
    setText("fp-mode", `${mode.emoji} ${mode.name}`);
  },
};

// ════════════════════════════════════════════════════════════
// 7. FLOATING PLAYER
// ════════════════════════════════════════════════════════════

const FloatingPlayer = {
  show() {
    $("floating-player")?.classList.remove("hidden");
  },
  hide() {
    $("floating-player")?.classList.add("hidden");
  },
  update() {
    if (!State.sessionActive) return;
    UI.updateSessionStats();
  },
};

// ════════════════════════════════════════════════════════════
// 8. AI MODAL
// ════════════════════════════════════════════════════════════

const AIModal = {
  show() {
    const modal = $("ai-modal");
    if (!modal) return;
    modal.classList.remove("hidden");
    $("modal-processing").classList.remove("hidden");
    $("modal-result").classList.add("hidden");
    this._runProcessingAnimation();
  },

  hide() {
    $("ai-modal")?.classList.add("hidden");
  },

  _runProcessingAnimation() {
    // Simple delay — no step elements anymore
    setTimeout(() => this._showResult(), 1200);
  },

  _showResult() {
    const inputs = {
      subject: State.subject,
      duration: State.duration,
      mood: State.mood,
      focusLevel: State.focusLevel,
      urgency: State.urgency,
    };
    const rec = AIEngine.generate(inputs);
    State.recommendation = rec;

    // Populate modal
    setText("result-mode-tag", `${rec.mode.emoji} ${rec.mode.name}`);
    setText("modal-title", `"${rec.title}"`);
    setText("res-genre", rec.mode.genre);
    setText("res-energy", rec.mode.energy);
    setText("res-focus", `${rec.focusScore}/10`);
    setText("res-productivity", `${rec.productivity}%`);
    setText("res-strategy", rec.mode.strategy);
    setText("rp-warmup-genre", rec.mode.phaseGenres.warmup);
    setText("rp-deepfocus-genre", rec.mode.phaseGenres.deepFocus);
    setText("rp-sprint-genre", rec.mode.phaseGenres.finalSprint);

    $("modal-processing").classList.add("hidden");
    $("modal-result").classList.remove("hidden");

    // Confetti
    this._spawnConfetti();
  },

  _spawnConfetti() {
    const container = $("result-confetti");
    if (!container) return;
    container.innerHTML = "";
    const colors = ["#7c3aed", "#06b6d4", "#f59e0b", "#10b981", "#f43f5e"];
    for (let i = 0; i < 30; i++) {
      const dot = document.createElement("div");
      dot.style.cssText = `
        position:absolute;
        width:${4 + Math.random() * 6}px;height:${4 + Math.random() * 6}px;
        background:${colors[Math.floor(Math.random() * colors.length)]};
        border-radius:50%;
        left:${Math.random() * 100}%;
        top:${Math.random() * 100}%;
        opacity:0;
        animation: confettiDrop ${0.8 + Math.random() * 0.8}s ease ${Math.random() * 0.5}s forwards;
      `;
      container.appendChild(dot);
    }
    // Inject animation if not present
    if (!document.getElementById("confetti-style")) {
      const style = document.createElement("style");
      style.id = "confetti-style";
      style.textContent = `
        @keyframes confettiDrop {
          0%   { opacity:1; transform: translateY(-20px) rotate(0deg); }
          100% { opacity:0; transform: translateY(60px) rotate(360deg); }
        }
      `;
      document.head.appendChild(style);
    }
  },
};

// ════════════════════════════════════════════════════════════
// 9. COMPLETE MODAL
// ════════════════════════════════════════════════════════════

const CompleteModal = {
  show(session) {
    setText("cs-duration", `${session.actualMins} min`);
    setText("cs-completion", `${session.completionRate}%`);
    setText("cs-focus", `${session.focusScore}/10`);
    setText("cs-interruptions", session.interruptions);
    $("complete-modal")?.classList.remove("hidden");

    // Auto-save to journal
    if (typeof JournalManager !== "undefined") {
      JournalManager.recordSession({
        subject: State.subject,
        elapsed: State.elapsed,
        interruptions: session.interruptions,
        focusScore: session.focusScore,
        plannedDuration: State.duration * 60,
      });
    }
  },
  hide() {
    $("complete-modal")?.classList.add("hidden");
  },
};

// ════════════════════════════════════════════════════════════
// 11. TOAST NOTIFICATIONS
// ════════════════════════════════════════════════════════════

const Toast = {
  _icons: { success: "✅", error: "❌", warning: "⚠️", info: "ℹ️" },

  show(message, type = "info", duration = 3500) {
    const container = $("toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span class="toast-icon">${this._icons[type]}</span><span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = "toastOut 0.3s ease forwards";
      setTimeout(() => toast.remove(), 300);
    }, duration);
  },
};

// ════════════════════════════════════════════════════════════
// 12. SETUP FORM VALIDATION
// ════════════════════════════════════════════════════════════

const SetupForm = {
  validateStep1() {
    if (!State.subject.trim()) {
      Toast.show("Please enter a subject or topic", "error");
      $("subject")?.focus();
      return false;
    }
    if (!State.duration) {
      Toast.show("Please select a study duration", "error");
      return false;
    }
    return true;
  },
  validateStep2() {
    if (!State.mood) {
      Toast.show("Please select your current mood", "error");
      return false;
    }
    return true;
  },
  validateStep3() {
    if (!State.urgency) {
      Toast.show("Please select your deadline urgency", "error");
      return false;
    }
    return true;
  },
};

// ════════════════════════════════════════════════════════════
// 13. CLOCK
// ════════════════════════════════════════════════════════════

function startClock() {
  const update = () => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    setText("nav-time", `${hh}:${mm}`);
  };
  update();
  setInterval(update, 10000);
}

// ════════════════════════════════════════════════════════════
// 14. UTILITIES
// ════════════════════════════════════════════════════════════

function $(id) {
  return document.getElementById(id);
}

function setText(id, val) {
  const el = $(id);
  if (el) el.textContent = val;
}

function formatTime(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  if (h > 0)
    return `${String(h).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function formatDate(isoStr) {
  const d = new Date(isoStr);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function escHtml(str) {
  return String(str).replace(
    /[&<>"']/g,
    (m) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        m
      ],
  );
}

function updateSliderFill(slider) {
  const pct = ((slider.value - slider.min) / (slider.max - slider.min)) * 100;
  slider.style.setProperty("--val", `${pct}%`);
}

function injectSvgGradient() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.style.cssText = "position:absolute;pointer-events:none";
  svg.innerHTML = `
    <defs>
      <linearGradient id="timer-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#7c3aed"/>
        <stop offset="100%" stop-color="#06b6d4"/>
      </linearGradient>
    </defs>
  `;
  document.body.prepend(svg);
}

// ════════════════════════════════════════════════════════════
// 15. EVENT BINDING
// ════════════════════════════════════════════════════════════

function bindEvents() {
  // ── Navigation ──────────────────────────────────────────────
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const view = btn.dataset.view;
      UI.showView(view);
    });
  });

  // ── Theme Toggle ────────────────────────────────────────────
  $("theme-toggle")?.addEventListener("click", () => {
    const isDark =
      document.documentElement.getAttribute("data-theme") === "dark";
    if (isDark) {
      document.documentElement.removeAttribute("data-theme");
      localStorage.setItem("theme", "light");
      document.querySelector(".theme-icon").textContent = "🌙";
    } else {
      document.documentElement.setAttribute("data-theme", "dark");
      localStorage.setItem("theme", "dark");
      document.querySelector(".theme-icon").textContent = "☀️";
    }
  });

  // ── Setup Step 1 ────────────────────────────────────────────
  const subjectInput = $("subject");
  if (subjectInput) {
    subjectInput.addEventListener("input", (e) => {
      State.subject = e.target.value;
    });
  }

  document.querySelectorAll(".suggestion-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const val = chip.dataset.value;
      State.subject = val;
      if (subjectInput) subjectInput.value = val;
    });
  });

  document.querySelectorAll(".duration-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".duration-btn").forEach((b) => {
        b.classList.remove("selected");
        b.setAttribute("aria-checked", "false");
      });
      btn.classList.add("selected");
      btn.setAttribute("aria-checked", "true");
      State.duration = parseInt(btn.dataset.value);
    });
  });

  $("step1-next")?.addEventListener("click", () => {
    if (SetupForm.validateStep1()) UI.goToStep(2);
  });

  // ── Setup Step 2 ────────────────────────────────────────────
  document.querySelectorAll(".mood-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".mood-btn").forEach((b) => {
        b.classList.remove("selected");
        b.setAttribute("aria-checked", "false");
      });
      btn.classList.add("selected");
      btn.setAttribute("aria-checked", "true");
      State.mood = btn.dataset.mood;
    });
  });

  $("step2-prev")?.addEventListener("click", () => UI.goToStep(1));
  $("step2-next")?.addEventListener("click", () => {
    if (SetupForm.validateStep2()) UI.goToStep(3);
  });

  // ── Setup Step 3 ────────────────────────────────────────────
  const focusSlider = $("focus-level");
  if (focusSlider) {
    focusSlider.addEventListener("input", (e) => {
      State.focusLevel = parseInt(e.target.value);
      setText("focus-value-badge", `${State.focusLevel} / 10`);
      updateSliderFill(e.target);
    });
    updateSliderFill(focusSlider);
  }

  document.querySelectorAll(".urgency-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".urgency-btn").forEach((b) => {
        b.classList.remove("selected");
        b.setAttribute("aria-checked", "false");
      });
      btn.classList.add("selected");
      btn.setAttribute("aria-checked", "true");
      State.urgency = btn.dataset.urgency;
    });
  });

  $("step3-prev")?.addEventListener("click", () => UI.goToStep(2));

  $("generate-btn")?.addEventListener("click", () => {
    if (!SetupForm.validateStep3()) return;
    AIModal.show();
  });

  // ── AI Modal ────────────────────────────────────────────────
  $("modal-backdrop")?.addEventListener("click", AIModal.hide.bind(AIModal));
  $("btn-cancel-modal")?.addEventListener("click", AIModal.hide.bind(AIModal));

  $("btn-start-session")?.addEventListener("click", () => {
    AIModal.hide();
    if (!State.recommendation) return;
    UI.populateSessionView(State.recommendation);
    SessionTracker.start(State.recommendation);
  });

  // ── Session Controls ─────────────────────────────────────────
  $("btn-pause-session")?.addEventListener("click", () =>
    SessionTracker.togglePause(),
  );
  $("btn-end-session")?.addEventListener("click", () => {
    if (confirm("End your study session now?")) {
      SessionTracker.end(false);
    }
  });

  // Playlist phase switchers
  document.querySelectorAll(".ps-btn").forEach((btn) => {
    btn.addEventListener("click", () =>
      SessionTracker.switchPhase(btn.dataset.phase),
    );
  });

  // ── YouTube Music Controls ────────────────────────────────────
  $("yt-playpause")?.addEventListener("click", () => MusicPlayer.toggle());
  $("yt-prev")?.addEventListener("click", () => MusicPlayer.prev());
  $("yt-next")?.addEventListener("click", () => MusicPlayer.next());

  const volSlider = $("yt-volume");
  if (volSlider) {
    const syncFill = (v) => volSlider.style.setProperty("--val", `${v}%`);
    syncFill(75);
    volSlider.addEventListener("input", (e) => {
      const v = parseInt(e.target.value, 10);
      MusicPlayer.setVolume(v);
      syncFill(v);
    });
  }

  // ── Floating Player ──────────────────────────────────────────
  $("fp-go-session")?.addEventListener("click", () => UI.showView("session"));
  $("fp-pause-btn")?.addEventListener("click", () =>
    SessionTracker.togglePause(),
  );

  // ── Complete Modal ───────────────────────────────────────────
  $("complete-backdrop")?.addEventListener("click", () => CompleteModal.hide());

  $("btn-new-session")?.addEventListener("click", () => {
    CompleteModal.hide();
    // Reset form
    State.subject = "";
    State.mood = "";
    State.urgency = "";
    State.focusLevel = 5;
    State.currentStep = 1;
    if (subjectInput) subjectInput.value = "";
    document
      .querySelectorAll(".mood-btn, .urgency-btn, .duration-btn")
      .forEach((b) => {
        b.classList.remove("selected");
        b.setAttribute("aria-checked", "false");
      });
    document
      .querySelector('.duration-btn[data-value="60"]')
      ?.classList.add("selected");
    State.duration = 60;
    if (focusSlider) {
      focusSlider.value = 5;
      updateSliderFill(focusSlider);
    }
    setText("focus-value-badge", "5 / 10");
    UI.showView("setup");
    UI.goToStep(1);
  });

  // ── Dashboard ────────────────────────────────────────────────
  $("btn-clear-data")?.addEventListener("click", () => {
    if (confirm("Clear all session data? This cannot be undone.")) {
      Storage.clearAll();
      setText("nav-streak-count", 0);
      Toast.show("🗑️ All data cleared", "warning");
    }
  });
}

// ════════════════════════════════════════════════════════════
// 16. APP INIT
// ════════════════════════════════════════════════════════════

function init() {
  // Load persisted data
  Storage.loadSessions();
  Storage.loadStreak();

  // Load theme
  const savedTheme = localStorage.getItem("theme") || "light";
  if (savedTheme === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
    const themeIcon = document.querySelector(".theme-icon");
    if (themeIcon) themeIcon.textContent = "☀️";
  }

  // Inject SVG gradient for timer ring
  injectSvgGradient();

  // Start clock
  startClock();

  // Bind all events
  bindEvents();

  // Set defaults in form
  UI.goToStep(1);

  // Update nav streak
  setText("nav-streak-count", State.streak.current);

  // Init Journal
  if (typeof JournalManager !== "undefined") {
    JournalManager.init();
  }

  // Smooth intro
  requestAnimationFrame(() => {
    document.body.style.opacity = "0";
    document.body.style.transition = "opacity 0.5s ease";
    requestAnimationFrame(() => {
      document.body.style.opacity = "1";
    });
  });

  console.log("🎵 StudySpace initialized successfully!");
}

// ── Boot ───────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", init);
