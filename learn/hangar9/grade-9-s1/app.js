/* Hangar 9 — MTHS Grade 9 · Semester 1 Aerospace STEM Academy
 * Zero-dependency interactive web game aligned to:
 *   - IAR115 Intro to Engineering Design (Edmonds College ENGR& 114 / LWTech ENGR 100)
 *   - Honors Geometry Semester 1 (Big Ideas: Geometry, Math & You Ch. 1–6)
 *   - SCI221 Honors Biology Semester 1 (Miller & Levine / WA WSSLS HS-LS1)
 */

(function () {
  "use strict";

  const STORAGE_KEY = "hangar9_mths_g9_s1_v1";
  const SYNC_META_KEY = "hangar9_mths_g9_s1_sync_v1";
  const APP_ID = "hangar9-g9-s1";
  const SYNC_DEBOUNCE_MS = 12000;
  const MAX_SYNC_BYTES = 60000;
  const CROCKFORD_ALPHABET = "ABCDEFGHJKMNPQRSTVWXYZ23456789";

  const RANKS = [
    { minXp: 0, title: "Flight Cadet" },
    { minXp: 250, title: "Shop Technician" },
    { minXp: 550, title: "Flight Engineer" },
    { minXp: 900, title: "Lead Systems Designer" },
    { minXp: 1200, title: "Aerospace Scholar" },
  ];

  const PILLARS = [
    {
      id: "cad",
      code: "Bay 01 · IAR115",
      title: "Design & CAD Bay",
      source: "Intro to Engineering Design · Edmonds College ENGR& 114 & LWTech ENGR 100",
      cssClass: "pillar-cad",
      missions: [
        {
          id: "cad-edp",
          title: "1.1 Bracket Design Sprint",
          sub: "Engineering Design Process & multi-constraint bracket tuning",
          sourceTag: "IAR115 · ENGR 100",
          xp: 120,
          objective:
            "Order the Engineering Design Process, then optimize an aerospace servo-mount bracket to pass mass, strength, and unit-cost constraints.",
        },
        {
          id: "cad-ortho",
          title: "1.2 Blueprint Projection Lab",
          sub: "3D Isometric to Top / Front / Right-Side orthographic views",
          sourceTag: "IAR115 · ENGR& 114",
          xp: 140,
          objective:
            "Inspect each 3D isometric aerospace part and plot its exact third-angle Top, Front, and Right-Side orthographic blueprint silhouettes.",
        },
        {
          id: "cad-fab",
          title: "1.3 SOLIDWORKS & Fab Shop",
          sub: "Parametric CAD tolerances & 3D Printer / Laser / CNC routing",
          sourceTag: "IAR115 · SOLIDWORKS",
          xp: 130,
          objective:
            "Calibrate a parametric mounting flange for an M8 aerospace bolt, then route shop work orders to the right MTHS fabrication machine.",
        },
      ],
    },
    {
      id: "geom",
      code: "Bay 02 · Honors Geometry",
      title: "Flight Geometry Lab",
      source: "Big Ideas: Geometry, Math & You · Semester 1 (Chapters 1–6)",
      cssClass: "pillar-geom",
      missions: [
        {
          id: "geom-radar",
          title: "2.1 Paine Field Approach Radar",
          sub: "Parallel runways, transversals & angle equations (Ch. 1 & 3)",
          sourceTag: "Geometry S1 · Ch. 3",
          xp: 120,
          objective:
            "Solve corresponding, alternate interior, consecutive interior, and algebraic transversal angles across parallel runways RWY 16L and RWY 16R.",
        },
        {
          id: "geom-transform",
          title: "2.2 Autopilot Transform Nav",
          sub: "Translations, reflections & origin rotations (Ch. 4)",
          sourceTag: "Geometry S1 · Ch. 4",
          xp: 140,
          objective:
            "Program exact rigid transformations on the Cartesian radar plane to dock the UAV footprint into the target landing zone.",
        },
        {
          id: "geom-truss",
          title: "2.3 Wing Truss Inspector",
          sub: "Congruent triangles SSS/SAS/ASA/AAS/HL & inequalities (Ch. 5–6)",
          sourceTag: "Geometry S1 · Ch. 5–6",
          xp: 130,
          objective:
            "Verify paired wing-spar triangles for structural congruence (catching SSA/AAA traps) and validate triangle side and exterior-angle specs.",
        },
      ],
    },
    {
      id: "bio",
      code: "Bay 03 · SCI221",
      title: "Orbital Bio-Pod Lab",
      source: "Honors Biology · Miller & Levine / WA WSSLS (HS-LS1)",
      cssClass: "pillar-bio",
      missions: [
        {
          id: "bio-membrane",
          title: "3.1 Membrane Airlock & Osmosis",
          sub: "Tonicity, homeostasis & passive vs. active transport (HS-LS1-3)",
          sourceTag: "SCI221 · HS-LS1-3",
          xp: 120,
          objective:
            "Stabilize orbital algal cells in an isotonic bath and route O₂, H₂O, glucose, and Na⁺ through the right cell membrane mechanism.",
        },
        {
          id: "bio-reactor",
          title: "3.2 Closed-Loop Bio-Reactor",
          sub: "Photosynthesis & cellular respiration balance (HS-LS1-5 / 7)",
          sourceTag: "SCI221 · HS-LS1-5/7",
          xp: 140,
          objective:
            "Couple chloroplast photosynthesis with mitochondrial cellular respiration, then balance cabin O₂, CO₂, and glucose output in orbit.",
        },
        {
          id: "bio-mitosis",
          title: "3.3 Radiation Mitosis Scanner",
          sub: "Mitosis phases & G1/G2/M cell-cycle checkpoints (HS-LS1-4)",
          sourceTag: "SCI221 · HS-LS1-4",
          xp: 130,
          objective:
            "Sequence live mitotic stages under fluorescence microscopy and act as the cell-cycle checkpoint officer during solar radiation exposure.",
        },
      ],
    },
  ];

  const CAPSTONE_MISSION = {
    id: "capstone-s1",
    pillarCode: "Semester 1 Checkride",
    title: "Paine Field Flight Readiness Review",
    sourceTag: "All 3 Honors STEM Labs",
    xp: 200,
    objective:
      "Clear all 6 integrated Semester 1 pre-flight inspection stations across Engineering Design, Honors Geometry, and Honors Biology.",
  };

  function getAllMissionList() {
    const list = [];
    PILLARS.forEach((p) => {
      p.missions.forEach((m) => list.push({ ...m, pillarCode: p.code }));
    });
    list.push(CAPSTONE_MISSION);
    return list;
  }

  const VALID_MISSION_IDS = new Set(getAllMissionList().map((m) => m.id));

  function recomputeXp(completed) {
    return getAllMissionList().reduce(
      (sum, m) => (completed && completed[m.id] ? sum + m.xp : sum),
      0
    );
  }

  function parseTimestampMs(val) {
    if (typeof val === "number" && Number.isFinite(val)) return val;
    if (typeof val === "string" && val.trim()) {
      const asNum = Number(val);
      if (Number.isFinite(asNum)) return asNum;
      const parsed = Date.parse(val);
      if (Number.isFinite(parsed)) return parsed;
    }
    return 0;
  }

  function sanitizeProgressState(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const completed = {};
    if (src.completed && typeof src.completed === "object") {
      Object.keys(src.completed).forEach((id) => {
        if (VALID_MISSION_IDS.has(id) && src.completed[id]) {
          completed[id] = true;
        }
      });
    }
    const checkpoints = {};
    if (src.checkpoints && typeof src.checkpoints === "object") {
      Object.keys(src.checkpoints).forEach((id) => {
        if (!VALID_MISSION_IDS.has(id) || completed[id]) return;
        const cp = src.checkpoints[id];
        if (cp && typeof cp === "object" && cp.data && typeof cp.data === "object") {
          checkpoints[id] = {
            updatedAt: parseTimestampMs(cp.updatedAt),
            label: typeof cp.label === "string" ? cp.label.slice(0, 80) : "",
            data: cp.data,
          };
        }
      });
    }
    const activeId =
      typeof src.activeMissionId === "string" &&
      VALID_MISSION_IDS.has(src.activeMissionId) &&
      !completed[src.activeMissionId]
        ? src.activeMissionId
        : null;

    return {
      version: 2,
      completed,
      xp: recomputeXp(completed),
      audioEnabled: src.audioEnabled !== false,
      checkpoints,
      activeMissionId: activeId,
      updatedAt: parseTimestampMs(src.updatedAt),
    };
  }

  function exportCleanPayload(st) {
    const clean = sanitizeProgressState(st);
    return {
      version: 2,
      completed: clean.completed,
      xp: clean.xp,
      audioEnabled: clean.audioEnabled,
      checkpoints: clean.checkpoints,
      activeMissionId: clean.activeMissionId,
      updatedAt: clean.updatedAt,
    };
  }

  function mergeProgressStates(localRaw, remoteRaw) {
    const local = sanitizeProgressState(localRaw);
    const remote = sanitizeProgressState(remoteRaw);

    const completed = { ...remote.completed, ...local.completed };
    const checkpoints = {};
    const cpIds = new Set([
      ...Object.keys(local.checkpoints),
      ...Object.keys(remote.checkpoints),
    ]);
    cpIds.forEach((id) => {
      if (completed[id]) return;
      const l = local.checkpoints[id];
      const r = remote.checkpoints[id];
      if (l && r) {
        checkpoints[id] = (l.updatedAt || 0) >= (r.updatedAt || 0) ? l : r;
      } else {
        checkpoints[id] = l || r;
      }
    });

    const remoteNewer = (remote.updatedAt || 0) > (local.updatedAt || 0);
    const preferredActive = remoteNewer ? remote.activeMissionId : local.activeMissionId;
    const activeMissionId =
      preferredActive && !completed[preferredActive] ? preferredActive : null;

    return {
      version: 2,
      completed,
      xp: recomputeXp(completed),
      audioEnabled: remoteNewer ? remote.audioEnabled : local.audioEnabled,
      checkpoints,
      activeMissionId,
      updatedAt: Math.max(local.updatedAt || 0, remote.updatedAt || 0),
    };
  }

  function statesEqual(a, b) {
    return JSON.stringify(exportCleanPayload(a)) === JSON.stringify(exportCleanPayload(b));
  }

  /* -------------------- Persistent State & Audio -------------------- */
  let state = loadState();
  let syncMeta = loadSyncMeta();
  let activeMissionId = null;
  let syncStatus = syncMeta.code ? "idle" : "local"; // local | idle | syncing | ok | pending | offline
  let syncDirty = false;
  let syncDebounceTimer = null;
  let syncInFlight = false;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return sanitizeProgressState(JSON.parse(raw));
      }
    } catch (_) {
      // Fallback to clean state if localStorage is unavailable
    }
    return sanitizeProgressState({});
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(exportCleanPayload(state)));
    } catch (_) {
      // Ignore storage quota errors in private browsing
    }
  }

  function loadSyncMeta() {
    try {
      const raw = localStorage.getItem(SYNC_META_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const code = normalizeSyncCode(parsed.code || "");
        return {
          code: code || "",
          lastSyncedAt: Number(parsed.lastSyncedAt) || 0,
        };
      }
    } catch (_) {
      // Ignore storage errors
    }
    return { code: "", lastSyncedAt: 0 };
  }

  function saveSyncMeta() {
    try {
      localStorage.setItem(SYNC_META_KEY, JSON.stringify(syncMeta));
    } catch (_) {
      // Ignore storage errors
    }
  }

  function normalizeSyncCode(raw) {
    if (typeof raw !== "string") return "";
    const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
    if (cleaned.length < 8 || cleaned.length > 48) return "";
    return cleaned;
  }

  function generateSyncCode() {
    const bytes = new Uint8Array(12);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i++) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    let chars = "";
    for (let i = 0; i < bytes.length; i++) {
      chars += CROCKFORD_ALPHABET[bytes[i] % CROCKFORD_ALPHABET.length];
    }
    return `H9-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
  }

  function getSyncApiUrl(code) {
    const host = window.location.hostname;
    const isSameOriginApi =
      host === "learn.twocommanews.com" ||
      host === "localhost" ||
      host === "127.0.0.1";
    const base = isSameOriginApi
      ? "/api/v1/sync"
      : "https://learn.twocommanews.com/api/v1/sync";
    return `${base}/${encodeURIComponent(code)}?app=${encodeURIComponent(APP_ID)}`;
  }

  function getMagicSyncLink(code) {
    const url = new URL(window.location.href);
    url.searchParams.set("sync", code);
    url.hash = "";
    return url.toString();
  }

  function formatRelativeTime(ts) {
    if (!ts) return "never";
    const diffSec = Math.max(0, Math.round((Date.now() - ts) / 1000));
    if (diffSec < 15) return "just now";
    if (diffSec < 60) return `${diffSec}s ago`;
    const diffMin = Math.round(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    try {
      return new Date(ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    } catch (_) {
      return "synced";
    }
  }

  function encodeBackupCode(st) {
    const json = JSON.stringify(exportCleanPayload(st));
    const bytes = new TextEncoder().encode(json);
    let binary = "";
    bytes.forEach((b) => { binary += String.fromCharCode(b); });
    const b64 = btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return `H9B1:${b64}`;
  }

  function decodeBackupCode(raw) {
    const trimmed = (raw || "").trim();
    if (!trimmed) throw new Error("Paste a backup code first.");
    let jsonStr = trimmed;
    if (trimmed.startsWith("H9B1:")) {
      const b64 = trimmed.slice(5).replace(/-/g, "+").replace(/_/g, "/");
      const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
      const binary = atob(b64 + pad);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      jsonStr = new TextDecoder().decode(bytes);
    }
    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== "object" || !parsed.completed) {
      throw new Error("Unrecognized Hangar 9 backup format.");
    }
    return sanitizeProgressState(parsed);
  }

  async function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        // Fallback below
      }
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.cssText = "position:fixed;left:-9999px;top:-9999px;";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  }

  let audioCtx = null;
  function playTone(type) {
    if (!state.audioEnabled) return;
    try {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;
      const notes =
        type === "win"
          ? [523.25, 659.25, 783.99, 1046.5]
          : type === "ok"
          ? [523.25, 659.25]
          : type === "err"
          ? [240, 185]
          : [440];
      notes.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type === "err" ? "sawtooth" : "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.06, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.16);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.17);
      });
    } catch (_) {
      // Audio is optional
    }
  }

  /* -------------------- DOM References -------------------- */
  const elViewHub = document.getElementById("view-hub");
  const elViewMission = document.getElementById("view-mission");
  const elPillarsGrid = document.getElementById("pillars-grid");
  const elHudRank = document.getElementById("hud-rank");
  const elHudXp = document.getElementById("hud-xp");
  const elHudMissions = document.getElementById("hud-missions");
  const elHubProgressPct = document.getElementById("hub-progress-pct");
  const elHubProgressFill = document.getElementById("hub-progress-fill");
  const elCapstoneStatus = document.getElementById("capstone-badge-status");
  const elBtnStartNext = document.getElementById("btn-start-next");
  const elBtnLaunchCapstone = document.getElementById("btn-launch-capstone");

  const elMissionPillarTag = document.getElementById("mission-pillar-tag");
  const elMissionSourceTag = document.getElementById("mission-source-tag");
  const elMissionStepCounter = document.getElementById("mission-step-counter");
  const elMissionCheckpointPill = document.getElementById("mission-checkpoint-pill");
  const elBtnRestartMission = document.getElementById("btn-restart-mission");
  const elMissionTitle = document.getElementById("mission-title");
  const elMissionObjective = document.getElementById("mission-objective");
  const elMissionXpReward = document.getElementById("mission-xp-reward");
  const elStageHost = document.getElementById("mission-stage-host");
  const elFeedback = document.getElementById("mission-feedback");

  const elModalSyllabus = document.getElementById("modal-syllabus");
  const elBtnAudio = document.getElementById("btn-audio");

  // Cloud Sync UI references
  const elBtnSync = document.getElementById("btn-sync");
  const elSyncDot = document.getElementById("sync-dot");
  const elSyncBtnLabel = document.getElementById("sync-btn-label");
  const elModalSync = document.getElementById("modal-sync");
  const elSyncPanelUnlinked = document.getElementById("sync-panel-unlinked");
  const elSyncPanelLinked = document.getElementById("sync-panel-linked");
  const elSyncCodeDisplay = document.getElementById("sync-code-display");
  const elSyncMetaLine = document.getElementById("sync-meta-line");
  const elSyncModalStatus = document.getElementById("sync-modal-status");
  const elInpSyncCode = document.getElementById("inp-sync-code");
  const elInpSyncSwitch = document.getElementById("inp-sync-switch");
  const elSyncBackupText = document.getElementById("sync-backup-text");

  /* -------------------- Cloud Sync Engine -------------------- */
  function setSyncModalMessage(kind, text) {
    if (!elSyncModalStatus) return;
    if (!text) {
      elSyncModalStatus.className = "sync-status-banner hidden";
      elSyncModalStatus.textContent = "";
      return;
    }
    elSyncModalStatus.className = `sync-status-banner ${kind}`;
    elSyncModalStatus.textContent = text;
  }

  function updateSyncUi() {
    const linked = Boolean(syncMeta.code);
    if (elSyncDot && elSyncBtnLabel) {
      elSyncDot.className = "sync-dot";
      if (!linked) {
        elSyncDot.classList.add("sync-local");
        elSyncBtnLabel.textContent = "Cloud Sync";
      } else if (syncStatus === "syncing" || syncStatus === "pending") {
        elSyncDot.classList.add("sync-busy");
        elSyncBtnLabel.textContent = syncStatus === "syncing" ? "Syncing…" : "Saving…";
      } else if (syncStatus === "offline") {
        elSyncDot.classList.add("sync-err");
        elSyncBtnLabel.textContent = "Sync Offline";
      } else {
        elSyncDot.classList.add("sync-ok");
        elSyncBtnLabel.textContent = "Synced ✓";
      }
    }

    if (elSyncPanelUnlinked && elSyncPanelLinked) {
      elSyncPanelUnlinked.classList.toggle("hidden", linked);
      elSyncPanelLinked.classList.toggle("hidden", !linked);
      if (linked) {
        elSyncCodeDisplay.textContent = syncMeta.code;
        const statusText =
          syncStatus === "syncing"
            ? "Syncing with cloud…"
            : syncStatus === "pending"
            ? "Saved locally · cloud sync queued"
            : syncStatus === "offline"
            ? "Offline · saved locally, will retry"
            : `Synced · ${formatRelativeTime(syncMeta.lastSyncedAt)}`;
        elSyncMetaLine.textContent = statusText;
      }
    }
  }

  function buildPutBody() {
    const now = state.updatedAt || Date.now();
    const payload = exportCleanPayload({ ...state, updatedAt: now });
    const body = JSON.stringify({ updatedAt: now, payload });
    if (body.length > MAX_SYNC_BYTES) {
      // Trim checkpoints if payload ever approached limit (normally <3 KB)
      const trimmed = { ...payload, checkpoints: {} };
      return JSON.stringify({ updatedAt: now, payload: trimmed });
    }
    return body;
  }

  function scheduleCloudPush() {
    if (!syncMeta.code) return;
    syncDirty = true;
    syncStatus = "pending";
    updateSyncUi();
    if (syncDebounceTimer) clearTimeout(syncDebounceTimer);
    syncDebounceTimer = setTimeout(() => {
      syncDebounceTimer = null;
      pullAndMergeCloud({ requireExisting: false, allowRerenderHub: false });
    }, SYNC_DEBOUNCE_MS);
  }

  async function pushCloudNow({ keepalive = false } = {}) {
    if (!syncMeta.code) return { ok: false, reason: "unlinked" };
    if (syncDebounceTimer) {
      clearTimeout(syncDebounceTimer);
      syncDebounceTimer = null;
    }
    const url = getSyncApiUrl(syncMeta.code);
    const body = buildPutBody();

    if (keepalive) {
      try {
        syncDirty = false;
        fetch(url, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: true,
        }).catch(() => {});
      } catch (_) {
        // Best effort on pagehide
      }
      return { ok: true, keepalive: true };
    }

    syncInFlight = true;
    syncStatus = "syncing";
    updateSyncUi();
    try {
      const res = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json().catch(() => ({}));
      syncDirty = false;
      syncMeta.lastSyncedAt = parseTimestampMs(data.updatedAt) || Date.now();
      saveSyncMeta();
      syncStatus = "ok";
      updateSyncUi();
      return { ok: true };
    } catch (err) {
      syncStatus = "offline";
      updateSyncUi();
      return { ok: false, error: err && err.message ? err.message : "Network error" };
    } finally {
      syncInFlight = false;
    }
  }

  async function pullAndMergeCloud({ codeOverride = "", requireExisting = false, allowRerenderHub = true } = {}) {
    const code = normalizeSyncCode(codeOverride || syncMeta.code);
    if (!code) return { ok: false, reason: "invalid_code" };

    syncInFlight = true;
    syncStatus = "syncing";
    updateSyncUi();
    try {
      const res = await fetch(getSyncApiUrl(code), { method: "GET" });
      if (res.status === 404) {
        if (requireExisting) {
          syncStatus = syncMeta.code ? "ok" : "local";
          updateSyncUi();
          return { ok: false, notFound: true };
        }
        // First time pushing this code to cloud
        syncMeta.code = code;
        saveSyncMeta();
        return await pushCloudNow();
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const remoteEnvelope = await res.json();
      const remotePayload =
        remoteEnvelope && remoteEnvelope.payload ? remoteEnvelope.payload : remoteEnvelope;
      const remoteState = sanitizeProgressState({
        ...remotePayload,
        updatedAt: Math.max(
          parseTimestampMs(remoteEnvelope && remoteEnvelope.updatedAt),
          parseTimestampMs(remotePayload && remotePayload.updatedAt)
        ),
      });

      const beforeLocal = exportCleanPayload(state);
      const merged = mergeProgressStates(state, remoteState);
      const localChanged = !statesEqual(beforeLocal, merged);
      const remoteNeedsUpdate = !statesEqual(remoteState, merged);

      state = merged;
      saveState();

      syncMeta.code = code;
      syncMeta.lastSyncedAt = Date.now();
      saveSyncMeta();

      if (remoteNeedsUpdate || syncDirty) {
        await pushCloudNow();
      } else {
        syncDirty = false;
        syncStatus = "ok";
        updateSyncUi();
      }

      if (allowRerenderHub && !activeMissionId) {
        renderHub();
      } else {
        updateHud();
      }

      return { ok: true, localChanged, remoteNeedsUpdate };
    } catch (err) {
      syncStatus = "offline";
      updateSyncUi();
      return { ok: false, error: err && err.message ? err.message : "Network error" };
    } finally {
      syncInFlight = false;
    }
  }

  /* -------------------- Mid-Mission Checkpoint Helpers -------------------- */
  function getCheckpoint(missionId) {
    const cp = state.checkpoints && state.checkpoints[missionId];
    return cp && cp.data ? cp.data : null;
  }

  function showCheckpointSavedPill(text) {
    if (!elMissionCheckpointPill) return;
    elMissionCheckpointPill.textContent = text || "Checkpoint saved";
    elMissionCheckpointPill.classList.remove("hidden");
  }

  function hideCheckpointSavedPill() {
    if (!elMissionCheckpointPill) return;
    elMissionCheckpointPill.classList.add("hidden");
  }

  function saveCheckpoint(missionId, data, label) {
    if (!VALID_MISSION_IDS.has(missionId)) return;
    const now = Date.now();
    state.checkpoints = state.checkpoints || {};
    state.checkpoints[missionId] = {
      updatedAt: now,
      label: label || "",
      data,
    };
    state.activeMissionId = missionId;
    state.updatedAt = now;
    saveState();
    showCheckpointSavedPill(syncMeta.code ? "Checkpoint saved · Cloud queued" : "Checkpoint saved");
    scheduleCloudPush();
  }

  function clearCheckpoint(missionId, { immediatePush = false } = {}) {
    if (state.checkpoints && state.checkpoints[missionId]) {
      delete state.checkpoints[missionId];
      state.updatedAt = Date.now();
      saveState();
      if (immediatePush) {
        pushCloudNow();
      } else {
        scheduleCloudPush();
      }
    }
    if (activeMissionId === missionId) {
      hideCheckpointSavedPill();
    }
  }

  function getMostRecentCheckpointMission() {
    const allMissions = getAllMissionList();
    let best = null;
    allMissions.forEach((m) => {
      if (state.completed[m.id]) return;
      const cp = state.checkpoints && state.checkpoints[m.id];
      if (cp && (!best || (cp.updatedAt || 0) > (best.cp.updatedAt || 0))) {
        best = { mission: m, cp };
      }
    });
    return best;
  }

  function getRankTitle(xp) {
    let rank = RANKS[0].title;
    for (const r of RANKS) {
      if (xp >= r.minXp) rank = r.title;
    }
    return rank;
  }

  function updateHud() {
    const allMissions = getAllMissionList();
    const doneCount = allMissions.filter((m) => state.completed[m.id]).length;
    const pct = Math.round((doneCount / allMissions.length) * 100);

    elHudRank.textContent = getRankTitle(state.xp);
    elHudXp.textContent = `${state.xp} XP`;
    elHudMissions.textContent = `${doneCount} / ${allMissions.length}`;
    elHubProgressPct.textContent = `${pct}%`;
    elHubProgressFill.style.width = `${pct}%`;

    elBtnAudio.textContent = state.audioEnabled ? "Sound: On" : "Sound: Off";
    elBtnAudio.setAttribute("aria-pressed", String(state.audioEnabled));

    // Smart Hero primary button: resume active checkpoint if one exists
    const recentCp = getMostRecentCheckpointMission();
    if (elBtnStartNext) {
      if (recentCp) {
        elBtnStartNext.textContent = `Resume: ${recentCp.mission.title}`;
      } else {
        const next = allMissions.find((m) => !state.completed[m.id]);
        elBtnStartNext.textContent = next ? "Launch Next Mission" : "Replay Mission 1.1";
      }
    }

    const capCp = state.checkpoints && state.checkpoints[CAPSTONE_MISSION.id];
    if (state.completed[CAPSTONE_MISSION.id]) {
      elCapstoneStatus.textContent = "Status: Flight Wings Earned ✓";
      if (elBtnLaunchCapstone) elBtnLaunchCapstone.textContent = "Replay Flight Review";
    } else if (capCp) {
      elCapstoneStatus.textContent = `Status: In Progress · ${capCp.label || "Checkpoint Saved"}`;
      if (elBtnLaunchCapstone) elBtnLaunchCapstone.textContent = "Resume Flight Review";
    } else {
      const labsDone = allMissions.filter(
        (m) => m.id !== CAPSTONE_MISSION.id && state.completed[m.id]
      ).length;
      elCapstoneStatus.textContent =
        labsDone === 9
          ? "Status: All 9 Labs Cleared — Ready for Checkride"
          : `Status: Open (${labsDone}/9 Labs Cleared)`;
      if (elBtnLaunchCapstone) elBtnLaunchCapstone.textContent = "Begin Flight Review";
    }

    updateSyncUi();
  }

  function renderHub() {
    updateHud();
    elPillarsGrid.innerHTML = "";

    PILLARS.forEach((pillar) => {
      const card = document.createElement("article");
      card.className = `pillar-card ${pillar.cssClass}`;

      const doneInPillar = pillar.missions.filter((m) => state.completed[m.id]).length;
      card.innerHTML = `
        <div class="pillar-header">
          <span class="pillar-code">${pillar.code} · ${doneInPillar}/3</span>
          <h2>${pillar.title}</h2>
          <p class="pillar-source">${pillar.source}</p>
        </div>
        <div class="mission-list"></div>
      `;

      const listEl = card.querySelector(".mission-list");
      pillar.missions.forEach((m) => {
        const isDone = Boolean(state.completed[m.id]);
        const cp = !isDone && state.checkpoints ? state.checkpoints[m.id] : null;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.id = `launch-${m.id}`;
        btn.className = `mission-btn${isDone ? " completed" : cp ? " in-progress" : ""}`;
        btn.innerHTML = `
          <span>
            <span class="mission-btn-title">${m.title}</span>
            <span class="mission-btn-sub">${m.sub}</span>
            ${cp && cp.label ? `<span class="mission-btn-checkpoint">Saved: ${cp.label}</span>` : ""}
          </span>
          <span class="mission-btn-status">${isDone ? "DONE ✓" : cp ? "RESUME" : `+${m.xp} XP`}</span>
        `;
        btn.addEventListener("click", () => launchMission(m.id));
        listEl.appendChild(btn);
      });

      elPillarsGrid.appendChild(card);
    });
  }

  function showHub() {
    activeMissionId = null;
    if (state.activeMissionId !== null) {
      state.activeMissionId = null;
      saveState();
    }
    elViewMission.classList.remove("active");
    elViewHub.classList.add("active");
    clearFeedback();
    hideCheckpointSavedPill();
    renderHub();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function clearFeedback() {
    elFeedback.className = "feedback-banner hidden";
    elFeedback.innerHTML = "";
  }

  function showFeedback(kind, message, actionBtn = null) {
    elFeedback.className = `feedback-banner ${kind}`;
    elFeedback.innerHTML = `<span>${message}</span>`;
    if (actionBtn) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-primary";
      btn.textContent = actionBtn.label;
      btn.addEventListener("click", actionBtn.onClick);
      elFeedback.appendChild(btn);
    }
  }

  function completeMission(missionId, summaryText) {
    const allMissions = getAllMissionList();
    const meta = allMissions.find((m) => m.id === missionId);
    const alreadyDone = Boolean(state.completed[missionId]);

    if (state.checkpoints && state.checkpoints[missionId]) {
      delete state.checkpoints[missionId];
    }
    state.activeMissionId = null;
    if (!alreadyDone && meta) {
      state.completed[missionId] = true;
      state.xp = recomputeXp(state.completed);
    }
    state.updatedAt = Date.now();
    saveState();
    hideCheckpointSavedPill();
    updateHud();
    if (syncMeta.code) {
      syncDirty = true;
      pullAndMergeCloud({ requireExisting: false, allowRerenderHub: false });
    }
    playTone("win");

    const nextMission = allMissions.find((m) => !state.completed[m.id]);
    showFeedback(
      "ok",
      `${summaryText} ${alreadyDone ? "(Mission already logged — practice complete!)" : `Awarded +${meta ? meta.xp : 100} XP!`}`,
      nextMission
        ? { label: `Next: ${nextMission.title} →`, onClick: () => launchMission(nextMission.id) }
        : { label: "Return to Hangar Map", onClick: showHub }
    );
  }

  function setStepLabel(text) {
    elMissionStepCounter.textContent = text;
  }

  function launchMission(missionId, { fresh = false } = {}) {
    const allMissions = getAllMissionList();
    const meta = allMissions.find((m) => m.id === missionId);
    if (!meta) return;

    if (fresh) {
      clearCheckpoint(missionId);
    }

    const hadCheckpoint = Boolean(!fresh && getCheckpoint(missionId));
    activeMissionId = missionId;
    if (!state.completed[missionId]) {
      state.activeMissionId = missionId;
      saveState();
    }

    elViewHub.classList.remove("active");
    elViewMission.classList.add("active");
    clearFeedback();
    if (hadCheckpoint) {
      showCheckpointSavedPill("Resumed checkpoint");
    } else {
      hideCheckpointSavedPill();
    }

    elMissionPillarTag.textContent = meta.pillarCode;
    elMissionSourceTag.textContent = meta.sourceTag;
    elMissionTitle.textContent = meta.title;
    elMissionObjective.textContent = meta.objective;
    elMissionXpReward.textContent = state.completed[missionId] ? "CLEARED ✓" : `+${meta.xp} XP`;
    elStageHost.innerHTML = "";
    window.scrollTo({ top: 0, behavior: "smooth" });

    const handlers = {
      "cad-edp": runCadEdpMission,
      "cad-ortho": runCadOrthoMission,
      "cad-fab": runCadFabMission,
      "geom-radar": runGeomRadarMission,
      "geom-transform": runGeomTransformMission,
      "geom-truss": runGeomTrussMission,
      "bio-membrane": runBioMembraneMission,
      "bio-reactor": runBioReactorMission,
      "bio-mitosis": runBioMitosisMission,
      "capstone-s1": runCapstoneMission,
    };

    if (handlers[missionId]) handlers[missionId]();
  }

  /* =========================================================================
   * BAY 01 — DESIGN & CAD (IAR115 / ENGR& 114 / ENGR 100)
   * ========================================================================= */

  /* --- Mission 1.1: Engineering Design Process & Bracket Optimizer --- */
  function runCadEdpMission() {
    const saved = getCheckpoint("cad-edp") || {};
    let stage = saved.stage === 2 ? 2 : 1;

    function renderStage1() {
      setStepLabel("Stage 1 of 2 · Design Process");
      clearFeedback();

      const correctOrder = [
        "Define Problem & Constraints",
        "Research & Brainstorm",
        "Build Prototype",
        "Test & Collect Data",
        "Iterate & Optimize",
      ];
      const shuffled = [
        "Test & Collect Data",
        "Define Problem & Constraints",
        "Iterate & Optimize",
        "Build Prototype",
        "Research & Brainstorm",
      ];
      const validSet = new Set(correctOrder);
      const slots =
        Array.isArray(saved.slots) && saved.slots.length === 5
          ? saved.slots.map((v) => (validSet.has(v) ? v : null))
          : [null, null, null, null, null];

      const persistStage1 = () => {
        const filled = slots.filter(Boolean).length;
        saveCheckpoint(
          "cad-edp",
          { stage: 1, slots: [...slots] },
          `Stage 1 of 2 · ${filled}/5 Steps Ordered`
        );
      };

      elStageHost.innerHTML = `
        <div class="lab-panel">
          <h3>Order the Engineering Design Process (LWTech ENGR 100 / IAR115)</h3>
          <p class="micro-note">Click the steps below in exact engineering sequence to unlock the Servo Bracket CAD Bench. Click a filled slot to remove it.</p>
          <div class="slot-list" id="edp-slots"></div>
          <div class="chip-bank" id="edp-bank"></div>
          <div class="action-bar">
            <button type="button" class="btn-secondary" id="edp-clear">Reset Order</button>
            <button type="button" class="btn-primary" id="edp-check">Verify Design Sequence</button>
          </div>
        </div>
      `;

      const slotsHost = document.getElementById("edp-slots");
      const bankHost = document.getElementById("edp-bank");

      function paint() {
        slotsHost.innerHTML = "";
        slots.forEach((val, i) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `seq-slot${val ? " filled" : ""}`;
          btn.innerHTML = `<span class="seq-slot-num">STEP 0${i + 1}</span><span class="seq-slot-val">${val || "Select step..."}</span>`;
          btn.addEventListener("click", () => {
            if (slots[i]) {
              slots[i] = null;
              persistStage1();
              paint();
            }
          });
          slotsHost.appendChild(btn);
        });

        bankHost.innerHTML = "";
        shuffled.forEach((label) => {
          const used = slots.includes(label);
          const chip = document.createElement("button");
          chip.type = "button";
          chip.className = "step-chip";
          chip.textContent = label;
          chip.disabled = used;
          chip.addEventListener("click", () => {
            const idx = slots.indexOf(null);
            if (idx !== -1) {
              slots[idx] = label;
              playTone("click");
              persistStage1();
              paint();
            }
          });
          bankHost.appendChild(chip);
        });
      }

      document.getElementById("edp-clear").addEventListener("click", () => {
        slots.fill(null);
        clearFeedback();
        persistStage1();
        paint();
      });

      document.getElementById("edp-check").addEventListener("click", () => {
        if (slots.includes(null)) {
          playTone("err");
          showFeedback("warn", "Fill all 5 Engineering Design Process slots before checking.");
          return;
        }
        const exact = slots.every((v, i) => v === correctOrder[i]);
        if (exact) {
          playTone("ok");
          saveCheckpoint(
            "cad-edp",
            { stage: 2, matKey: "abs", thickness: 5, cutout: 15 },
            "Stage 2 of 2 · Bracket Optimizer"
          );
          showFeedback(
            "ok",
            "Correct sequence! Engineers always define constraints before brainstorming, prototyping, testing, and iterating.",
            { label: "Enter Bracket Optimizer →", onClick: () => { stage = 2; renderStage2(); } }
          );
        } else {
          playTone("err");
          showFeedback(
            "err",
            "Not quite — remember: Define constraints first, then Research/Brainstorm, Prototype, Test, and Iterate."
          );
        }
      });

      paint();
    }

    function renderStage2() {
      setStepLabel("Stage 2 of 2 · Constraint Optimization");
      clearFeedback();

      const MATERIALS = {
        abs: { name: "ABS Polymer (3D Printed)", density: 1.05, strength: 45, cost: 8, fill: "#E7DFD3", stroke: "#6E6557" },
        al6061: { name: "Aluminum 6061-T6", density: 2.7, strength: 310, cost: 18, fill: "#D9E4F0", stroke: "#1B4F8A" },
        steel: { name: "304 Stainless Steel", density: 7.9, strength: 515, cost: 24, fill: "#CBD5E1", stroke: "#334155" },
        carbon: { name: "Carbon-Fiber Composite", density: 1.6, strength: 480, cost: 56, fill: "#334155", stroke: "#0F172A" },
      };

      const cp2 = getCheckpoint("cad-edp") || {};
      let matKey = MATERIALS[cp2.matKey] ? cp2.matKey : "abs";
      let thickness = Number.isFinite(Number(cp2.thickness))
        ? Math.min(12, Math.max(3, Number(cp2.thickness)))
        : 5;
      let cutout = Number.isFinite(Number(cp2.cutout))
        ? Math.min(50, Math.max(0, Number(cp2.cutout)))
        : 15;

      const persistStage2 = () => {
        saveCheckpoint(
          "cad-edp",
          { stage: 2, matKey, thickness, cutout },
          `Stage 2 of 2 · ${MATERIALS[matKey].name.split(" ")[0]} ${thickness}mm`
        );
      };

      elStageHost.innerHTML = `
        <div class="lab-split">
          <div class="stage-canvas-box">
            <svg id="bracket-svg" viewBox="0 0 360 230" aria-label="Aerospace servo bracket cross section"></svg>
            <div class="equation-box" id="bracket-specs-line">
              Specs: Mass &le; 180 g · Safety Factor &ge; 2.50&times; · Cost &le; $42
            </div>
          </div>
          <div class="lab-panel">
            <h3>UAV Aileron Servo Bracket Spec Bench</h3>
            <div class="control-group">
              <div class="control-label-row"><label for="sel-mat">Alloy / Material</label></div>
              <select id="sel-mat">
                <option value="abs">ABS Polymer (Light, low strength)</option>
                <option value="al6061">Aluminum 6061-T6 (Aerospace standard)</option>
                <option value="steel">304 Stainless Steel (Heavy, very strong)</option>
                <option value="carbon">Carbon-Fiber Composite (Ultra-light, costly)</option>
              </select>
            </div>
            <div class="control-group">
              <div class="control-label-row">
                <label for="rng-thick">Rib Thickness</label>
                <span id="val-thick" class="mono">5 mm</span>
              </div>
              <input id="rng-thick" type="range" min="3" max="12" step="1" value="5" />
            </div>
            <div class="control-group">
              <div class="control-label-row">
                <label for="rng-cut">Weight-Relief Pocket Cutout</label>
                <span id="val-cut" class="mono">15%</span>
              </div>
              <input id="rng-cut" type="range" min="0" max="50" step="5" value="15" />
            </div>

            <div class="telemetry-list" id="bracket-telemetry"></div>

            <div class="action-bar">
              <span class="micro-note">All 3 bars must be green to pass review.</span>
              <button type="button" class="btn-primary" id="btn-submit-bracket">Submit for Design Review</button>
            </div>
          </div>
        </div>
      `;

      const selMat = document.getElementById("sel-mat");
      const rngThick = document.getElementById("rng-thick");
      const rngCut = document.getElementById("rng-cut");
      selMat.value = matKey;
      rngThick.value = String(thickness);
      rngCut.value = String(cutout);
      const valThick = document.getElementById("val-thick");
      const valCut = document.getElementById("val-cut");
      const svg = document.getElementById("bracket-svg");
      const telemetryHost = document.getElementById("bracket-telemetry");

      function computeMetrics() {
        const mat = MATERIALS[matKey];
        const mass = Math.round(mat.density * (24 + thickness * 8.5) * (1 - cutout / 140));
        const safetyFactor = Number(
          ((mat.strength / 100) * (0.42 + thickness * 0.095) * (1 - cutout / 220)).toFixed(2)
        );
        const cost = Math.round(mat.cost + thickness * 1.6 + cutout * 0.18);
        return { mat, mass, safetyFactor, cost };
      }

      function updateVisual() {
        valThick.textContent = `${thickness} mm`;
        valCut.textContent = `${cutout}%`;
        const { mat, mass, safetyFactor, cost } = computeMetrics();

        // Draw dynamic L-bracket with variable wall thickness & relief holes
        const wall = 14 + thickness * 3.2;
        const holeR = Math.max(0, (cutout / 50) * 16);
        svg.innerHTML = `
          <rect x="8" y="8" width="344" height="214" rx="8" fill="#FAF8F4" stroke="#DDD6C7" />
          <path d="M55 38 H${55 + wall} V${188 - wall} H300 V188 H55 Z"
                fill="${mat.fill}" stroke="${mat.stroke}" stroke-width="2.4" stroke-linejoin="round" />
          <polygon points="${55 + wall},${188 - wall} ${55 + wall + 44},${188 - wall} ${55 + wall},${188 - wall - 44}"
                   fill="${mat.fill}" stroke="${mat.stroke}" stroke-width="2" />
          ${
            holeR > 2
              ? `<circle cx="${140}" cy="${188 - wall / 2}" r="${Math.min(holeR, wall * 0.36)}" fill="#FAF8F4" stroke="${mat.stroke}" stroke-width="1.6" />
                 <circle cx="${205}" cy="${188 - wall / 2}" r="${Math.min(holeR, wall * 0.36)}" fill="#FAF8F4" stroke="${mat.stroke}" stroke-width="1.6" />
                 <circle cx="${265}" cy="${188 - wall / 2}" r="${Math.min(holeR, wall * 0.36)}" fill="#FAF8F4" stroke="${mat.stroke}" stroke-width="1.6" />`
              : ""
          }
          <text x="20" y="26" font-family="JetBrains Mono, monospace" font-size="11" fill="#132238">${mat.name.toUpperCase()}</text>
          <text x="340" y="26" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="11" fill="#5A6475">WALL ${thickness}mm · RELIEF ${cutout}%</text>
          <text x="180" y="210" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#435266">MTHS IAR115 · SERVO MOUNT REV-${thickness}.${cutout}</text>
        `;

        const massOk = mass <= 180;
        const sfOk = safetyFactor >= 2.5;
        const costOk = cost <= 42;

        telemetryHost.innerHTML = `
          <div class="gauge-row">
            <div class="gauge-head"><span>Bracket Mass (Max 180 g)</span><span class="mono">${mass} g ${massOk ? "✓" : "✗"}</span></div>
            <div class="gauge-bar"><div class="gauge-fill ${massOk ? "gauge-pass" : "gauge-fail"}" style="width:${Math.min(100, (mass / 260) * 100)}%"></div></div>
          </div>
          <div class="gauge-row">
            <div class="gauge-head"><span>Structural Safety Factor (Min 2.50&times;)</span><span class="mono">${safetyFactor.toFixed(2)}&times; ${sfOk ? "✓" : "✗"}</span></div>
            <div class="gauge-bar"><div class="gauge-fill ${sfOk ? "gauge-pass" : "gauge-fail"}" style="width:${Math.min(100, (safetyFactor / 4.5) * 100)}%"></div></div>
          </div>
          <div class="gauge-row">
            <div class="gauge-head"><span>Unit Manufacturing Cost (Max $42)</span><span class="mono">$${cost} ${costOk ? "✓" : "✗"}</span></div>
            <div class="gauge-bar"><div class="gauge-fill ${costOk ? "gauge-pass" : "gauge-fail"}" style="width:${Math.min(100, (cost / 75) * 100)}%"></div></div>
          </div>
        `;
      }

      selMat.addEventListener("change", () => { matKey = selMat.value; persistStage2(); updateVisual(); });
      rngThick.addEventListener("input", () => { thickness = Number(rngThick.value); persistStage2(); updateVisual(); });
      rngCut.addEventListener("input", () => { cutout = Number(rngCut.value); persistStage2(); updateVisual(); });

      document.getElementById("btn-submit-bracket").addEventListener("click", () => {
        const { mass, safetyFactor, cost, mat } = computeMetrics();
        if (mass <= 180 && safetyFactor >= 2.5 && cost <= 42) {
          completeMission(
            "cad-edp",
            `Design Review Passed! Your ${mat.name} bracket (${mass} g, ${safetyFactor}× SF, $${cost}) satisfies every aerospace trade-off.`
          );
        } else {
          playTone("err");
          const fails = [];
          if (mass > 180) fails.push(`mass (${mass} g > 180 g)`);
          if (safetyFactor < 2.5) fails.push(`safety factor (${safetyFactor}× < 2.50×)`);
          if (cost > 42) fails.push(`cost ($${cost} > $42)`);
          showFeedback(
            "err",
            `Design Review rejected: out of spec on ${fails.join(", ")}. Iterate material, rib thickness, or relief pockets!`
          );
        }
      });

      updateVisual();
    }

    if (stage === 2) renderStage2();
    else renderStage1();
  }

  /* --- Mission 1.2: Orthographic <-> Isometric Blueprint Projection (ENGR& 114) --- */
  function computeOrthoViews(voxels) {
    // Coordinates: x in 0..2 (L->R), y in 0..2 (Back=0 -> Front=2), z in 0..2 (Bottom=0 -> Top=2)
    const set = new Set(voxels.map((v) => v.join(",")));
    const has = (x, y, z) => set.has(`${x},${y},${z}`);

    // Top view: row = y (0=Back..2=Front), col = x (0=Left..2=Right)
    const top = Array.from({ length: 3 }, (_, r) =>
      Array.from({ length: 3 }, (_, c) => [0, 1, 2].some((z) => has(c, r, z)))
    );
    // Front view: row = 2-z (Top..Bottom), col = x (Left..Right)
    const front = Array.from({ length: 3 }, (_, r) =>
      Array.from({ length: 3 }, (_, c) => [0, 1, 2].some((y) => has(c, y, 2 - r)))
    );
    // Right-Side view (3rd-angle): row = 2-z (Top..Bottom), col = 2-y (Front on left, Back on right)
    const right = Array.from({ length: 3 }, (_, r) =>
      Array.from({ length: 3 }, (_, c) => [0, 1, 2].some((x) => has(x, 2 - c, 2 - r)))
    );
    return { top, front, right };
  }

  function renderIsometricSvg(voxels) {
    // Isometric basis: x goes down-right (+30°), y goes down-left (+150°), z goes straight up (-90°)
    const s = 29;
    const cx = 165;
    const cy = 142;
    const cos30 = 0.866;
    const sin30 = 0.5;

    function proj(x, y, z) {
      // Map voxel (x:0..3, y:0..3, z:0..3) so Front (+y) faces bottom-left and Right (+x) faces bottom-right
      const px = cx + (x - y) * s * cos30;
      const py = cy + (x + y) * s * sin30 - z * s;
      return [px.toFixed(1), py.toFixed(1)];
    }

    // Painter's sort back-to-front: ascending x + y, then ascending z
    const sorted = [...voxels].sort((a, b) => a[0] + a[1] - (b[0] + b[1]) || a[2] - b[2]);

    const cubePaths = sorted
      .map(([x, y, z]) => {
        const p001 = proj(x, y, z + 1);
        const p101 = proj(x + 1, y, z + 1);
        const p111 = proj(x + 1, y + 1, z + 1);
        const p011 = proj(x, y + 1, z + 1);

        const p100 = proj(x + 1, y, z);
        const p110 = proj(x + 1, y + 1, z);
        const p010 = proj(x, y + 1, z);

        // Top face (z+1), Front face (y+1, bottom-left), Right face (x+1, bottom-right)
        return `
          <polygon points="${p001} ${p101} ${p111} ${p011}" fill="#DCE9F6" stroke="#132238" stroke-width="1.3" stroke-linejoin="round" />
          <polygon points="${p011} ${p111} ${p110} ${p010}" fill="#8FB6DE" stroke="#132238" stroke-width="1.3" stroke-linejoin="round" />
          <polygon points="${p101} ${p100} ${p110} ${p111}" fill="#4A7EB5" stroke="#132238" stroke-width="1.3" stroke-linejoin="round" />
        `;
      })
      .join("");

    return `
      <svg viewBox="0 0 330 250" aria-label="3D isometric aerospace machined block">
        <rect x="6" y="6" width="318" height="238" rx="8" fill="#FAF8F4" stroke="#DDD6C7" />
        <!-- Isometric Orientation Compass -->
        <text x="165" y="25" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#1B4F8A" font-weight="700">TOP (+Z) ↓</text>
        <text x="64" y="232" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#1B4F8A" font-weight="700">↗ FRONT VIEW</text>
        <text x="266" y="232" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#1B4F8A" font-weight="700">RIGHT VIEW ↖</text>
        ${cubePaths}
      </svg>
    `;
  }

  function runCadOrthoMission() {
    const PARTS = [
      {
        name: "Part A · L-Channel Rib",
        hint: "Left column rises 3 units tall along the back; base extends right along the bottom.",
        voxels: [
          [0, 0, 0], [0, 0, 1], [0, 0, 2],
          [1, 0, 0], [2, 0, 0],
          [0, 1, 0], [1, 1, 0], [2, 1, 0],
        ],
      },
      {
        name: "Part B · Stepped Wing Cleat",
        hint: "Watch the front-right step and the tall rear-left tower.",
        voxels: [
          [0, 0, 0], [0, 0, 1], [0, 0, 2],
          [1, 0, 0], [1, 0, 1],
          [0, 1, 0], [1, 1, 0],
          [1, 2, 0], [2, 2, 0],
        ],
      },
      {
        name: "Part C · Avionics Flange Block",
        hint: "Tall back wall on the left/center plus a forward mounting foot at the front-right.",
        voxels: [
          [0, 0, 0], [0, 0, 1], [0, 0, 2],
          [1, 0, 0], [1, 0, 1], [1, 0, 2],
          [2, 0, 0],
          [0, 1, 0], [2, 1, 0],
          [2, 2, 0], [2, 2, 1],
        ],
      },
    ];

    const emptyGrid = () => Array.from({ length: 3 }, () => [false, false, false]);
    const validGrid = (g) =>
      Array.isArray(g) &&
      g.length === 3 &&
      g.every((row) => Array.isArray(row) && row.length === 3);

    const saved = getCheckpoint("cad-ortho") || {};
    let idx =
      Number.isInteger(saved.idx) && saved.idx >= 0 && saved.idx < PARTS.length
        ? saved.idx
        : 0;

    function renderPart() {
      const part = PARTS[idx];
      setStepLabel(`Part ${idx + 1} of ${PARTS.length} · ${part.name}`);
      clearFeedback();

      const truth = computeOrthoViews(part.voxels);
      const cp = getCheckpoint("cad-ortho") || {};
      const reuseGrid = cp.idx === idx && cp.user;
      const user = {
        top: reuseGrid && validGrid(cp.user.top) ? cp.user.top.map((r) => r.map(Boolean)) : emptyGrid(),
        front: reuseGrid && validGrid(cp.user.front) ? cp.user.front.map((r) => r.map(Boolean)) : emptyGrid(),
        right: reuseGrid && validGrid(cp.user.right) ? cp.user.right.map((r) => r.map(Boolean)) : emptyGrid(),
      };

      const persistOrtho = (nextIdx = idx, nextUser = user) => {
        const nextPart = PARTS[nextIdx] || part;
        saveCheckpoint(
          "cad-ortho",
          {
            idx: nextIdx,
            user: {
              top: nextUser.top.map((r) => [...r]),
              front: nextUser.front.map((r) => [...r]),
              right: nextUser.right.map((r) => [...r]),
            },
          },
          `Part ${nextIdx + 1} of ${PARTS.length} · ${nextPart.name.split(" · ")[0]}`
        );
      };

      elStageHost.innerHTML = `
        <div class="lab-split">
          <div class="stage-canvas-box">
            ${renderIsometricSvg(part.voxels)}
            <p class="micro-note"><strong>${part.name}:</strong> ${part.hint}</p>
          </div>
          <div class="lab-panel">
            <h3>Plot Third-Angle Orthographic Projections</h3>
            <p class="micro-note">Click cells to shade solid material visible from each camera direction (3&times;3 bounding cube).</p>
            <div class="ortho-views-grid" style="margin-top:12px;">
              <div class="ortho-card">
                <h4>Top View</h4>
                <div class="micro-note" style="margin:0 0 6px;font-size:11px;">Back (top) &rarr; Front (bottom)</div>
                <div class="grid-3x3" data-view="top"></div>
              </div>
              <div class="ortho-card">
                <h4>Front View</h4>
                <div class="micro-note" style="margin:0 0 6px;font-size:11px;">Left &rarr; Right</div>
                <div class="grid-3x3" data-view="front"></div>
              </div>
              <div class="ortho-card">
                <h4>Right-Side</h4>
                <div class="micro-note" style="margin:0 0 6px;font-size:11px;">Front (left) &rarr; Back (right)</div>
                <div class="grid-3x3" data-view="right"></div>
              </div>
            </div>
            <div class="action-bar">
              <div class="inline-flex">
                <button type="button" class="btn-small" id="ortho-clear">Clear Grids</button>
                <button type="button" class="btn-small" id="ortho-hint">Hint: Highlight 1 View</button>
              </div>
              <button type="button" class="btn-primary" id="ortho-check">Check Blueprint</button>
            </div>
          </div>
        </div>
      `;

      function paintGrids() {
        ["top", "front", "right"].forEach((viewKey) => {
          const host = elStageHost.querySelector(`.grid-3x3[data-view="${viewKey}"]`);
          host.innerHTML = "";
          for (let r = 0; r < 3; r++) {
            for (let c = 0; c < 3; c++) {
              const cell = document.createElement("button");
              cell.type = "button";
              cell.className = `grid-cell${user[viewKey][r][c] ? " active" : ""}`;
              cell.setAttribute("aria-label", `${viewKey} row ${r + 1} col ${c + 1}`);
              cell.addEventListener("click", () => {
                user[viewKey][r][c] = !user[viewKey][r][c];
                playTone("click");
                persistOrtho();
                paintGrids();
              });
              host.appendChild(cell);
            }
          }
        });
      }

      document.getElementById("ortho-clear").addEventListener("click", () => {
        ["top", "front", "right"].forEach((k) => {
          user[k] = emptyGrid();
        });
        clearFeedback();
        persistOrtho();
        paintGrids();
      });

      document.getElementById("ortho-hint").addEventListener("click", () => {
        // Fill the first mismatched view or top view as an instructional scaffold
        const wrongKey = ["top", "front", "right"].find(
          (k) => JSON.stringify(user[k]) !== JSON.stringify(truth[k])
        );
        if (wrongKey) {
          user[wrongKey] = truth[wrongKey].map((row) => [...row]);
          persistOrtho();
          paintGrids();
          showFeedback("warn", `Scaffold applied: ${wrongKey.toUpperCase()} view projected — now complete the remaining views!`);
        }
      });

      document.getElementById("ortho-check").addEventListener("click", () => {
        const mismatches = ["top", "front", "right"].filter(
          (k) => JSON.stringify(user[k]) !== JSON.stringify(truth[k])
        );
        if (mismatches.length === 0) {
          if (idx < PARTS.length - 1) {
            playTone("ok");
            persistOrtho(idx + 1, { top: emptyGrid(), front: emptyGrid(), right: emptyGrid() });
            showFeedback(
              "ok",
              `${part.name} orthographic blueprint verified! Zero projection errors.`,
              { label: "Next Machined Part →", onClick: () => { idx++; renderPart(); } }
            );
          } else {
            completeMission(
              "cad-ortho",
              "All 3 ENGR& 114 third-angle orthographic blueprints matched their 3D isometric solids!"
            );
          }
        } else {
          playTone("err");
          showFeedback(
            "err",
            `Projection mismatch in: ${mismatches.map((m) => m.toUpperCase()).join(", ")}. Check which columns/rows have solid cubes along that viewing axis.`
          );
        }
      });

      paintGrids();
    }

    renderPart();
  }

  /* --- Mission 1.3: SOLIDWORKS Parametric CAD & MTHS Fab Shop Router --- */
  function runCadFabMission() {
    const savedInit = getCheckpoint("cad-fab") || {};

    function renderStage1() {
      setStepLabel("Stage 1 of 2 · Parametric CAD");
      clearFeedback();

      const cp1 = getCheckpoint("cad-fab") || {};
      let width = Number.isFinite(Number(cp1.width)) ? Math.min(50, Math.max(26, Number(cp1.width))) : 30;
      let holeDia = Number.isFinite(Number(cp1.holeDia)) ? Math.min(10, Math.max(7, Number(cp1.holeDia))) : 7.4;
      let fillet = Number.isFinite(Number(cp1.fillet)) ? Math.min(8, Math.max(0, Number(cp1.fillet))) : 2;

      const persistStage1 = () => {
        saveCheckpoint(
          "cad-fab",
          { stage: 1, width, holeDia, fillet },
          `Stage 1 of 2 · W=${width} Ø${holeDia.toFixed(1)}`
        );
      };

      elStageHost.innerHTML = `
        <div class="lab-split">
          <div class="stage-canvas-box">
            <svg id="flange-svg" viewBox="0 0 360 230" aria-label="Parametric aluminum mounting flange"></svg>
            <div class="equation-box">
              M8 Bolt Spec: Hole &Oslash; = 8.4 &plusmn; 0.2 mm · Edge Margin e &ge; 1.5&times;&Oslash; · W &le; 44 mm · Fillet 3–6 mm
            </div>
          </div>
          <div class="lab-panel">
            <h3>SOLIDWORKS Parametric Flange Calibrator</h3>
            <p class="micro-note">In parametric CAD, dimensions drive geometry via engineering equations. Tune parameters so the M8 titanium bolt clears with safe edge tear-out margin.</p>
            <div class="control-group" style="margin-top:12px;">
              <div class="control-label-row"><label for="cad-w">Plate Width (W)</label><span id="cad-w-val" class="mono">30 mm</span></div>
              <input id="cad-w" type="range" min="26" max="50" step="1" value="30" />
            </div>
            <div class="control-group">
              <div class="control-label-row"><label for="cad-d">Center Bore Diameter (&Oslash;)</label><span id="cad-d-val" class="mono">7.4 mm</span></div>
              <input id="cad-d" type="range" min="7.0" max="10.0" step="0.2" value="7.4" />
            </div>
            <div class="control-group">
              <div class="control-label-row"><label for="cad-r">Corner Fillet Radius (R)</label><span id="cad-r-val" class="mono">2 mm</span></div>
              <input id="cad-r" type="range" min="0" max="8" step="1" value="2" />
            </div>
            <div class="telemetry-list" id="cad-param-checks"></div>
            <div class="action-bar">
              <span class="micro-note">Edge distance e = (W &minus; &Oslash;) / 2</span>
              <button type="button" class="btn-primary" id="cad-param-verify">Lock CAD Sketch</button>
            </div>
          </div>
        </div>
      `;

      const elW = document.getElementById("cad-w");
      const elD = document.getElementById("cad-d");
      const elR = document.getElementById("cad-r");
      elW.value = String(width);
      elD.value = String(holeDia);
      elR.value = String(fillet);
      const svg = document.getElementById("flange-svg");
      const checks = document.getElementById("cad-param-checks");

      function update() {
        document.getElementById("cad-w-val").textContent = `${width} mm`;
        document.getElementById("cad-d-val").textContent = `${holeDia.toFixed(1)} mm`;
        document.getElementById("cad-r-val").textContent = `${fillet} mm`;

        const edgeDist = (width - holeDia) / 2;
        const minEdge = 1.5 * holeDia;
        const holeOk = holeDia >= 8.2 && holeDia <= 8.6;
        const edgeOk = edgeDist >= minEdge && width <= 44;
        const filletOk = fillet >= 3 && fillet <= 6;

        const scale = 3.2;
        const pxW = width * scale;
        const pxH = 120;
        const x0 = 180 - pxW / 2;
        const y0 = 115 - pxH / 2;
        const pxR = fillet * scale;
        const boreR = (holeDia * scale) / 2;

        svg.innerHTML = `
          <rect x="6" y="6" width="348" height="218" rx="8" fill="#FAF8F4" stroke="#DDD6C7" />
          <rect x="${x0}" y="${y0}" width="${pxW}" height="${pxH}" rx="${pxR}"
                fill="#E3EDF7" stroke="#1B4F8A" stroke-width="2.2" />
          <circle cx="180" cy="115" r="${boreR}" fill="#FAF8F4" stroke="${holeOk ? "#0F6E61" : "#B91C1C"}" stroke-width="2.2" />
          <!-- Centerlines -->
          <line x1="180" y1="${y0 - 12}" x2="180" y2="${y0 + pxH + 12}" stroke="#64748B" stroke-width="1" stroke-dasharray="5 3" />
          <line x1="${x0 - 12}" y1="115" x2="${x0 + pxW + 12}" y2="115" stroke="#64748B" stroke-width="1" stroke-dasharray="5 3" />
          <!-- Width Callout -->
          <line x1="${x0}" y1="34" x2="${x0 + pxW}" y2="34" stroke="#132238" stroke-width="1.2" />
          <text x="180" y="27" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="#132238">W = ${width} mm</text>
          <text x="180" y="208" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="#435266">
            &Oslash; ${holeDia.toFixed(1)} mm · Edge e = ${edgeDist.toFixed(1)} mm (need &ge; ${minEdge.toFixed(1)}) · R${fillet}
          </text>
        `;

        checks.innerHTML = `
          <div class="gauge-row"><div class="gauge-head"><span>M8 Clearance Bore (8.2–8.6 mm)</span><span class="mono">${holeDia.toFixed(1)} mm ${holeOk ? "✓" : "✗"}</span></div></div>
          <div class="gauge-row"><div class="gauge-head"><span>Edge Margin e &ge; 1.5&times;&Oslash; &amp; W &le; 44 mm</span><span class="mono">e=${edgeDist.toFixed(1)} / W=${width} ${edgeOk ? "✓" : "✗"}</span></div></div>
          <div class="gauge-row"><div class="gauge-head"><span>Stress-Relief Fillet (3–6 mm)</span><span class="mono">R${fillet} ${filletOk ? "✓" : "✗"}</span></div></div>
        `;
        return holeOk && edgeOk && filletOk;
      }

      elW.addEventListener("input", () => { width = Number(elW.value); persistStage1(); update(); });
      elD.addEventListener("input", () => { holeDia = Number(elD.value); persistStage1(); update(); });
      elR.addEventListener("input", () => { fillet = Number(elR.value); persistStage1(); update(); });

      document.getElementById("cad-param-verify").addEventListener("click", () => {
        if (update()) {
          playTone("ok");
          saveCheckpoint(
            "cad-fab",
            { stage: 2, choices: { o1: null, o2: null, o3: null } },
            "Stage 2 of 2 · MTHS Fab Shop"
          );
          showFeedback(
            "ok",
            "Fully constrained! Your parametric SOLIDWORKS sketch meets clearance, edge tear-out, and bay envelope specs.",
            { label: "Continue to Fab Shop Router →", onClick: renderStage2 }
          );
        } else {
          playTone("err");
          showFeedback("err", "One or more parametric constraints failed. Check bore diameter (8.2–8.6 mm), edge margin (e ≥ 1.5×Ø with W ≤ 44 mm), and fillet radius (3–6 mm).");
        }
      });

      update();
    }

    function renderStage2() {
      setStepLabel("Stage 2 of 2 · MTHS Fab Shop");
      clearFeedback();

      const ORDERS = [
        {
          id: "o1",
          title: "Curved Hollow Pitot-Tube Wind-Tunnel Prototype",
          desc: "Complex internal channels, rapid PLA plastic fit-check overnight.",
          answer: "3dp",
        },
        {
          id: "o2",
          title: "24 Flat Acrylic Instrument-Panel Faceplates",
          desc: "3 mm flat acrylic sheets requiring fast 2D contour cutting and crisp engraved labels.",
          answer: "laser",
        },
        {
          id: "o3",
          title: "6061-T6 Aluminum Rocket Motor Bulkhead",
          desc: "Solid aerospace aluminum billet needing ±0.05 mm precision bearing bore.",
          answer: "cnc",
        },
      ];

      const cp2 = getCheckpoint("cad-fab") || {};
      const validKeys = new Set(["3dp", "laser", "cnc"]);
      const savedChoices = cp2.choices && typeof cp2.choices === "object" ? cp2.choices : {};
      const choices = {
        o1: validKeys.has(savedChoices.o1) ? savedChoices.o1 : null,
        o2: validKeys.has(savedChoices.o2) ? savedChoices.o2 : null,
        o3: validKeys.has(savedChoices.o3) ? savedChoices.o3 : null,
      };

      const persistStage2 = () => {
        const pickedCount = Object.values(choices).filter(Boolean).length;
        saveCheckpoint(
          "cad-fab",
          { stage: 2, choices: { ...choices } },
          `Stage 2 of 2 · ${pickedCount}/3 Work Orders`
        );
      };

      elStageHost.innerHTML = `
        <div class="lab-panel">
          <h3>Route Work Orders to the Right MTHS Shop Machine</h3>
          <p class="micro-note">In IAR115, engineers match part geometry, material, and tolerance to the right fabrication process: FDM 3D Printer, CNC Laser Cutter, or 3-Axis CNC Mill.</p>
          <div id="fab-orders" style="display:flex;flex-direction:column;gap:14px;margin-top:14px;"></div>
          <div class="action-bar">
            <span class="micro-note">Select a machine for all 3 aerospace work orders.</span>
            <button type="button" class="btn-primary" id="fab-submit">Dispatch to Shop Floor</button>
          </div>
        </div>
      `;

      const host = document.getElementById("fab-orders");
      const machines = [
        { key: "3dp", label: "FDM 3D Printer", note: "Additive · complex 3D/hollow plastics" },
        { key: "laser", label: "CNC Laser Cutter", note: "2D sheet cutting · acrylic/wood/ply" },
        { key: "cnc", label: "3-Axis CNC Mill", note: "Subtractive · precision billet metal" },
      ];

      function paint() {
        host.innerHTML = "";
        ORDERS.forEach((o) => {
          const wrap = document.createElement("div");
          wrap.style.cssText = "background:#fff;border:1px solid #d6cfc0;border-radius:8px;padding:14px;";
          wrap.innerHTML = `
            <div style="font-weight:700;font-size:14.5px;margin-bottom:2px;">${o.title}</div>
            <div class="micro-note" style="margin:0 0 10px;">${o.desc}</div>
            <div class="choice-grid" style="margin:0;"></div>
          `;
          const grid = wrap.querySelector(".choice-grid");
          machines.forEach((m) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `choice-btn${choices[o.id] === m.key ? " selected" : ""}`;
            btn.innerHTML = `<strong>${m.label}</strong><span>${m.note}</span>`;
            btn.addEventListener("click", () => {
              choices[o.id] = m.key;
              playTone("click");
              persistStage2();
              paint();
            });
            grid.appendChild(btn);
          });
          host.appendChild(wrap);
        });
      }

      document.getElementById("fab-submit").addEventListener("click", () => {
        if (Object.values(choices).includes(null)) {
          playTone("err");
          showFeedback("warn", "Assign a shop machine to all 3 work orders first.");
          return;
        }
        const ok = ORDERS.every((o) => choices[o.id] === o.answer);
        if (ok) {
          completeMission(
            "cad-fab",
            "Shop Floor Dispatched! Parametric SOLIDWORKS specs and additive/laser/CNC fabrication routing mastered."
          );
        } else {
          playTone("err");
          showFeedback(
            "err",
            "Mismatch on the shop floor — remember: hollow plastic prototypes → 3D Printer, flat 2D acrylic sheets → CNC Laser, tight-tolerance aluminum billet → CNC Mill."
          );
        }
      });

      paint();
    }

    if (savedInit.stage === 2) renderStage2();
    else renderStage1();
  }

  /* =========================================================================
   * BAY 02 — FLIGHT GEOMETRY (Honors Geometry S1 · Big Ideas Ch. 1–6)
   * ========================================================================= */

  /* --- Mission 2.1: Paine Field Approach Radar (Parallel Lines & Transversals) --- */
  function runGeomRadarMission() {
    const SCENARIOS = [
      {
        title: "Clearance 1 · Corresponding Angles",
        givenLabel: "∠1 = 62°",
        prompt: "RWY 16L ∥ RWY 16R. Approach glide path t intersects RWY 16L at ∠1 = 62°. What is the corresponding intercept angle ∠5 at RWY 16R?",
        highlightA: 1,
        highlightB: 5,
        answer: 62,
        unit: "°",
        explain: "Corresponding angles formed by a transversal crossing parallel lines are congruent (∠5 = ∠1 = 62°).",
      },
      {
        title: "Clearance 2 · Consecutive Interior Angles",
        givenLabel: "∠4 = 118°",
        prompt: "Inbound vector creates interior angle ∠4 = 118° on RWY 16L. Compute consecutive (same-side) interior angle ∠5 on RWY 16R.",
        highlightA: 4,
        highlightB: 5,
        answer: 62,
        unit: "°",
        explain: "Consecutive interior angles between parallel lines are supplementary: 180° − 118° = 62°.",
      },
      {
        title: "Clearance 3 · Alternate Interior + Linear Pair",
        givenLabel: "∠3 = 54°",
        prompt: "Given interior angle ∠3 = 54°, find obtuse exterior angle ∠7 on parallel RWY 16R.",
        highlightA: 3,
        highlightB: 7,
        answer: 126,
        unit: "°",
        explain: "By Alternate Interior Angles, ∠6 = ∠3 = 54°. Since ∠6 and ∠7 form a linear pair, ∠7 = 180° − 54° = 126°.",
      },
      {
        title: "Clearance 4 · Algebraic Transversal Lock",
        givenLabel: "∠3 = (3x + 15)°, ∠6 = (5x − 25)°",
        prompt: "Alternate interior angles ∠3 = (3x + 15)° and ∠6 = (5x − 25)° must be congruent for parallel runways. Solve for the actual intercept angle ∠3 (in degrees).",
        highlightA: 3,
        highlightB: 6,
        answer: 75,
        unit: "°",
        explain: "Set 3x + 15 = 5x − 25 → 40 = 2x → x = 20. Substitute back: ∠3 = 3(20) + 15 = 75°.",
      },
    ];

    const saved = getCheckpoint("geom-radar") || {};
    let idx =
      Number.isInteger(saved.idx) && saved.idx >= 0 && saved.idx < SCENARIOS.length
        ? saved.idx
        : 0;

    function renderScenario() {
      const s = SCENARIOS[idx];
      setStepLabel(`Clearance ${idx + 1} of ${SCENARIOS.length} · ${s.title}`);
      clearFeedback();

      const cp = getCheckpoint("geom-radar") || {};
      const initialDraft = cp.idx === idx && typeof cp.draftAns === "string" ? cp.draftAns : "";

      const persistRadar = (nextIdx = idx, draftAns = "") => {
        saveCheckpoint(
          "geom-radar",
          { idx: nextIdx, draftAns: String(draftAns).slice(0, 16) },
          `Clearance ${nextIdx + 1} of ${SCENARIOS.length}`
        );
      };

      // Angle label coordinates around two parallel horizontal lines y=75 and y=165 crossed by transversal from (105,20) to (255,215)
      const angleCoords = {
        1: [122, 62], 2: [164, 62],
        3: [141, 95], 4: [182, 95],
        5: [192, 152], 6: [232, 152],
        7: [212, 185], 8: [252, 185],
      };

      const labelsSvg = Object.entries(angleCoords)
        .map(([num, [x, y]]) => {
          const n = Number(num);
          const isA = n === s.highlightA;
          const isB = n === s.highlightB;
          const fill = isA ? "#1B4F8A" : isB ? "#C45514" : "#64748B";
          const bg = isA ? "#EAF1F8" : isB ? "#FBF0E8" : "none";
          return `
            ${bg !== "none" ? `<circle cx="${x}" cy="${y - 4}" r="13" fill="${bg}" stroke="${fill}" stroke-width="1.5" />` : ""}
            <text x="${x}" y="${y}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="${isA || isB ? "700" : "500"}" fill="${fill}">∠${n}</text>
          `;
        })
        .join("");

      elStageHost.innerHTML = `
        <div class="lab-split">
          <div class="stage-canvas-box">
            <svg viewBox="0 0 360 225" aria-label="Paine Field parallel runway transversal radar">
              <rect x="6" y="6" width="348" height="213" rx="8" fill="#FAF8F4" stroke="#DDD6C7" />
              <!-- Parallel Runways -->
              <line x1="28" y1="75" x2="332" y2="75" stroke="#132238" stroke-width="3" />
              <line x1="28" y1="165" x2="332" y2="165" stroke="#132238" stroke-width="3" />
              <!-- Parallel Arrows -->
              <path d="M292 70 L300 75 L292 80" fill="none" stroke="#1B4F8A" stroke-width="2" />
              <path d="M292 160 L300 165 L292 170" fill="none" stroke="#1B4F8A" stroke-width="2" />
              <text x="34" y="67" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#132238" font-weight="700">RWY 16L</text>
              <text x="34" y="157" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#132238" font-weight="700">RWY 16R</text>
              <!-- Transversal Approach Vector -->
              <line x1="105" y1="20" x2="255" y2="215" stroke="#C45514" stroke-width="2.4" stroke-dasharray="6 4" />
              <text x="115" y="31" font-family="JetBrains Mono, monospace" font-size="10" fill="#C45514" font-weight="700">GLIDE PATH t</text>
              ${labelsSvg}
            </svg>
            <div class="equation-box">Given: ${s.givenLabel} (RWY 16L &parallel; RWY 16R)</div>
          </div>
          <div class="lab-panel">
            <h3>${s.title}</h3>
            <p style="margin:6px 0 14px;color:var(--ink-secondary);">${s.prompt}</p>
            <div class="control-group">
              <div class="control-label-row"><label for="radar-ans">Enter Angle Value (degrees)</label><span class="mono">0°–180°</span></div>
              <input id="radar-ans" type="number" min="1" max="179" placeholder="e.g. 62" />
            </div>
            <div class="action-bar">
              <span class="micro-note">Blue = Known · Orange = Target</span>
              <button type="button" class="btn-primary" id="radar-check">Transmit Clearance</button>
            </div>
          </div>
        </div>
      `;

      const input = document.getElementById("radar-ans");
      input.value = initialDraft;
      input.addEventListener("input", () => {
        persistRadar(idx, input.value);
      });

      const verify = () => {
        const val = Number(input.value);
        if (!Number.isFinite(val) || input.value.trim() === "") {
          playTone("err");
          showFeedback("warn", "Enter a degree measurement before transmitting clearance.");
          return;
        }
        if (Math.abs(val - s.answer) < 0.01) {
          if (idx < SCENARIOS.length - 1) {
            playTone("ok");
            persistRadar(idx + 1, "");
            showFeedback("ok", `Clearance locked! ${s.explain}`, {
              label: "Next Radar Vector →",
              onClick: () => { idx++; renderScenario(); },
            });
          } else {
            completeMission(
              "geom-radar",
              `All 4 Paine Field parallel-line clearances verified! ${s.explain}`
            );
          }
        } else {
          playTone("err");
          showFeedback("err", `Angle ${val}° misses the glide path. Check whether ∠${s.highlightA} and ∠${s.highlightB} are congruent or supplementary (sum to 180°).`);
        }
      };

      document.getElementById("radar-check").addEventListener("click", verify);
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") verify(); });
    }

    renderScenario();
  }

  /* --- Mission 2.2: Autopilot Rigid Transformations (Ch. 4) --- */
  function runGeomTransformMission() {
    const LEVELS = [
      {
        name: "Flight 1 · Vector Translation",
        prompt: "Translate UAV ΔABC into the dashed target landing zone ΔA'B'C' using vector ⟨dx, dy⟩.",
        start: [[-4, 1], [-2, 1], [-4, 4]],
        target: [[1, -2], [3, -2], [1, 1]],
        hint: "Compare vertex A(-4, 1) to A'(1, -2): dx = +5, dy = -3.",
      },
      {
        name: "Flight 2 · Axis Reflection + Translation",
        prompt: "Reflect UAV ΔABC across the y-axis, then translate it to match target ΔA'B'C'.",
        start: [[1, 2], [4, 2], [1, 4]],
        target: [[-1, 0], [-4, 0], [-1, 2]],
        hint: "Reflect across y-axis: (x, y) → (-x, y), then shift down 2 units ⟨0, -2⟩.",
      },
      {
        name: "Flight 3 · 90° CCW Rotation About Origin",
        prompt: "Rotate UAV ΔABC about the origin (0,0) into landing zone ΔA'B'C'.",
        start: [[2, 1], [5, 1], [2, 3]],
        target: [[-1, 2], [-1, 5], [-3, 2]],
        hint: "A 90° counterclockwise rotation about the origin maps (x, y) → (-y, x).",
      },
    ];

    const saved = getCheckpoint("geom-transform") || {};
    let idx =
      Number.isInteger(saved.idx) && saved.idx >= 0 && saved.idx < LEVELS.length
        ? saved.idx
        : 0;

    function samePoly(ptsA, ptsB) {
      const norm = (arr) =>
        arr.map(([x, y]) => `${Math.round(x)},${Math.round(y)}`).sort().join("|");
      return norm(ptsA) === norm(ptsB);
    }

    function validPoly(pts) {
      return (
        Array.isArray(pts) &&
        pts.length === 3 &&
        pts.every((p) => Array.isArray(p) && p.length === 2 && Number.isFinite(Number(p[0])) && Number.isFinite(Number(p[1])))
      );
    }

    function renderLevel() {
      const lv = LEVELS[idx];
      setStepLabel(`Flight ${idx + 1} of ${LEVELS.length} · ${lv.name}`);
      clearFeedback();

      const cp = getCheckpoint("geom-transform") || {};
      const reuse = cp.idx === idx;
      let current =
        reuse && validPoly(cp.current)
          ? cp.current.map(([x, y]) => [Number(x), Number(y)])
          : lv.start.map((p) => [...p]);
      const log =
        reuse && Array.isArray(cp.log)
          ? cp.log.filter((s) => typeof s === "string").slice(0, 24)
          : [];
      const initDx = reuse && Number.isFinite(Number(cp.dx)) ? Number(cp.dx) : 0;
      const initDy = reuse && Number.isFinite(Number(cp.dy)) ? Number(cp.dy) : 0;

      const persistTransform = (nextIdx = idx, nextCurrent = current, nextLog = log) => {
        const dxEl = document.getElementById("tr-dx");
        const dyEl = document.getElementById("tr-dy");
        const dxVal = nextIdx === idx && dxEl ? Number(dxEl.value) || 0 : 0;
        const dyVal = nextIdx === idx && dyEl ? Number(dyEl.value) || 0 : 0;
        saveCheckpoint(
          "geom-transform",
          {
            idx: nextIdx,
            current: nextCurrent.map((p) => [...p]),
            log: [...nextLog].slice(0, 24),
            dx: dxVal,
            dy: dyVal,
          },
          `Flight ${nextIdx + 1} of ${LEVELS.length} · ${nextLog.length} step${nextLog.length === 1 ? "" : "s"}`
        );
      };

      elStageHost.innerHTML = `
        <div class="lab-split">
          <div class="stage-canvas-box">
            <svg id="coord-svg" viewBox="0 0 340 340" aria-label="Cartesian coordinate plane for UAV rigid transformations"></svg>
            <div class="equation-box" id="coord-readout"></div>
          </div>
          <div class="lab-panel">
            <h3>${lv.name}</h3>
            <p class="micro-note" style="margin-bottom:12px;">${lv.prompt}</p>

            <div class="control-group" style="background:#fff;padding:12px;border:1px solid #d6cfc0;border-radius:8px;">
              <div class="control-label-row"><span>1. Translation Vector &lang;dx, dy&rang;</span></div>
              <div class="inline-flex" style="margin-top:6px;">
                <label class="mono" style="font-size:12px;">dx <input id="tr-dx" type="number" value="${initDx}" min="-10" max="10" style="width:68px;display:inline-block;" /></label>
                <label class="mono" style="font-size:12px;">dy <input id="tr-dy" type="number" value="${initDy}" min="-10" max="10" style="width:68px;display:inline-block;" /></label>
                <button type="button" class="btn-small" id="btn-do-translate">Apply Translate</button>
              </div>
            </div>

            <div class="control-group" style="background:#fff;padding:12px;border:1px solid #d6cfc0;border-radius:8px;">
              <div class="control-label-row"><span>2. Reflection</span></div>
              <div class="inline-flex" style="margin-top:6px;">
                <button type="button" class="btn-small" id="btn-ref-x">Reflect x-axis (x,-y)</button>
                <button type="button" class="btn-small" id="btn-ref-y">Reflect y-axis (-x,y)</button>
              </div>
            </div>

            <div class="control-group" style="background:#fff;padding:12px;border:1px solid #d6cfc0;border-radius:8px;">
              <div class="control-label-row"><span>3. Rotation About Origin (0,0)</span></div>
              <div class="inline-flex" style="margin-top:6px;">
                <button type="button" class="btn-small" id="btn-rot-90">90° CCW (-y,x)</button>
                <button type="button" class="btn-small" id="btn-rot-180">180° (-x,-y)</button>
                <button type="button" class="btn-small" id="btn-rot-270">270° CCW (y,-x)</button>
              </div>
            </div>

            <div class="micro-note mono" id="tr-log">Steps: (none yet)</div>

            <div class="action-bar">
              <div class="inline-flex">
                <button type="button" class="btn-small" id="btn-tr-reset">Reset UAV</button>
                <button type="button" class="btn-small" id="btn-tr-hint">Hint</button>
              </div>
              <button type="button" class="btn-primary" id="btn-tr-dock">Confirm Docking</button>
            </div>
          </div>
        </div>
      `;

      const svg = document.getElementById("coord-svg");
      const readout = document.getElementById("coord-readout");
      const logEl = document.getElementById("tr-log");

      function mapPt([x, y]) {
        // -6..+6 mapped into 20..320 (25px per unit)
        return [170 + x * 25, 170 - y * 25];
      }

      function draw() {
        let lines = "";
        for (let i = -6; i <= 6; i++) {
          const pos = 170 + i * 25;
          const isAxis = i === 0;
          lines += `<line x1="${pos}" y1="20" x2="${pos}" y2="320" stroke="${isAxis ? "#132238" : "#E5E0D5"}" stroke-width="${isAxis ? 1.8 : 1}" />`;
          lines += `<line x1="20" y1="${pos}" x2="320" y2="${pos}" stroke="${isAxis ? "#132238" : "#E5E0D5"}" stroke-width="${isAxis ? 1.8 : 1}" />`;
          if (i !== 0 && i % 2 === 0) {
            const yLbl = i === -6 ? 316 : i === 6 ? 29 : 173 - i * 25;
            lines += `<text x="${pos}" y="184" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#64748B">${i}</text>`;
            lines += `<text x="160" y="${yLbl}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#64748B">${i}</text>`;
          }
        }

        const polyStr = (pts) => pts.map((p) => mapPt(p).join(",")).join(" ");
        const curLabels = current
          .map((p, i) => {
            const [px, py] = mapPt(p);
            return `<circle cx="${px}" cy="${py}" r="4" fill="#1B4F8A" /><text x="${px + 6}" y="${py - 5}" font-family="JetBrains Mono, monospace" font-size="10" fill="#1B4F8A" font-weight="700">${["A", "B", "C"][i]}</text>`;
          })
          .join("");
        const tgtLabels = lv.target
          .map((p, i) => {
            const [px, py] = mapPt(p);
            return `<circle cx="${px}" cy="${py}" r="3.5" fill="#C45514" /><text x="${px + 6}" y="${py + 12}" font-family="JetBrains Mono, monospace" font-size="10" fill="#C45514" font-weight="700">${["A'", "B'", "C'"][i]}</text>`;
          })
          .join("");

        svg.innerHTML = `
          <rect x="4" y="4" width="332" height="332" rx="8" fill="#FFFFFF" stroke="#DDD6C7" />
          ${lines}
          <polygon points="${polyStr(lv.target)}" fill="rgba(196,85,20,0.12)" stroke="#C45514" stroke-width="2" stroke-dasharray="5 3" />
          <polygon points="${polyStr(current)}" fill="rgba(27,79,138,0.22)" stroke="#1B4F8A" stroke-width="2.2" />
          ${tgtLabels}
          ${curLabels}
        `;

        readout.textContent = `UAV: A(${current[0]}) B(${current[1]}) C(${current[2]})  |  Target: A'(${lv.target[0]}) B'(${lv.target[1]}) C'(${lv.target[2]})`;
        logEl.textContent = log.length ? `Steps: ${log.join(" → ")}` : "Steps: (none yet)";
      }

      document.getElementById("btn-do-translate").addEventListener("click", () => {
        const dx = Number(document.getElementById("tr-dx").value) || 0;
        const dy = Number(document.getElementById("tr-dy").value) || 0;
        current = current.map(([x, y]) => [x + dx, y + dy]);
        log.push(`T⟨${dx},${dy}⟩`);
        playTone("click");
        persistTransform();
        draw();
      });
      document.getElementById("btn-ref-x").addEventListener("click", () => {
        current = current.map(([x, y]) => [x, -y]);
        log.push("Ref(x)");
        playTone("click");
        persistTransform();
        draw();
      });
      document.getElementById("btn-ref-y").addEventListener("click", () => {
        current = current.map(([x, y]) => [-x, y]);
        log.push("Ref(y)");
        playTone("click");
        persistTransform();
        draw();
      });
      document.getElementById("btn-rot-90").addEventListener("click", () => {
        current = current.map(([x, y]) => [-y, x]);
        log.push("Rot(90°)");
        playTone("click");
        persistTransform();
        draw();
      });
      document.getElementById("btn-rot-180").addEventListener("click", () => {
        current = current.map(([x, y]) => [-x, -y]);
        log.push("Rot(180°)");
        playTone("click");
        persistTransform();
        draw();
      });
      document.getElementById("btn-rot-270").addEventListener("click", () => {
        current = current.map(([x, y]) => [y, -x]);
        log.push("Rot(270°)");
        playTone("click");
        persistTransform();
        draw();
      });
      document.getElementById("btn-tr-reset").addEventListener("click", () => {
        current = lv.start.map((p) => [...p]);
        log.length = 0;
        clearFeedback();
        persistTransform();
        draw();
      });
      document.getElementById("btn-tr-hint").addEventListener("click", () => {
        showFeedback("warn", `Nav Hint: ${lv.hint}`);
      });
      document.getElementById("btn-tr-dock").addEventListener("click", () => {
        if (samePoly(current, lv.target)) {
          if (idx < LEVELS.length - 1) {
            playTone("ok");
            const nextLv = LEVELS[idx + 1];
            persistTransform(idx + 1, nextLv.start.map((p) => [...p]), []);
            showFeedback("ok", `UAV docked cleanly! Rigid transformations preserve side lengths and angles.`, {
              label: "Next Flight Plan →",
              onClick: () => { idx++; renderLevel(); },
            });
          } else {
            completeMission(
              "geom-transform",
              "All 3 UAV coordinate rigid-transformation dockings completed with zero drift!"
            );
          }
        } else {
          playTone("err");
          showFeedback("err", "UAV footprint does not align with the dashed orange landing zone yet. Compare vertex coordinates or hit Reset UAV.");
        }
      });

      draw();
    }

    renderLevel();
  }

  /* --- Mission 2.3: Wing Truss Inspector (Ch. 5 & 6 Congruence + Triangle Inequality) --- */
  function runGeomTrussMission() {
    const CASES = [
      {
        title: "Truss Bay 1 · Shared Wing Spar",
        given: "Given: AB ≅ DE (1 tick), shared center rib BC ≅ BC (Reflexive Property), and included angles ∠ABC ≅ ∠DBC (1 arc).",
        answer: "SAS",
        explain: "Two pairs of sides plus the INCLUDED angle between them prove congruence by SAS.",
        svg: `
          <svg viewBox="0 0 340 200" aria-label="SAS wing truss triangles">
            <rect x="6" y="6" width="328" height="188" rx="8" fill="#FAF8F4" stroke="#DDD6C7" />
            <polygon points="55,160 170,160 170,45" fill="#EAF1F8" stroke="#1B4F8A" stroke-width="2.2" />
            <polygon points="285,160 170,160 170,45" fill="#FBF0E8" stroke="#C45514" stroke-width="2.2" />
            <line x1="170" y1="45" x2="170" y2="160" stroke="#132238" stroke-width="2.8" />
            <!-- 1 tick on bottom legs -->
            <line x1="112" y1="153" x2="112" y2="167" stroke="#1B4F8A" stroke-width="2.4" />
            <line x1="228" y1="153" x2="228" y2="167" stroke="#C45514" stroke-width="2.4" />
            <!-- Shared rib double tick -->
            <line x1="163" y1="100" x2="177" y2="100" stroke="#132238" stroke-width="2" />
            <line x1="163" y1="107" x2="177" y2="107" stroke="#132238" stroke-width="2" />
            <!-- Included right-ish angle arcs at bottom center -->
            <path d="M150 160 A20 20 0 0 1 170 140" fill="none" stroke="#1B4F8A" stroke-width="2.2" />
            <path d="M190 160 A20 20 0 0 0 170 140" fill="none" stroke="#C45514" stroke-width="2.2" />
            <text x="170" y="34" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="#132238">C (Shared Rib)</text>
            <text x="48" y="176" font-family="JetBrains Mono, monospace" font-size="11" fill="#1B4F8A">A</text>
            <text x="170" y="178" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="#132238">B</text>
            <text x="288" y="176" font-family="JetBrains Mono, monospace" font-size="11" fill="#C45514">D</text>
          </svg>
        `,
      },
      {
        title: "Truss Bay 2 · Ambiguous Rivet Inspection",
        given: "Given: Side PQ ≅ XY (1 tick), Side QR ≅ YZ (2 ticks), and NON-INCLUDED angle ∠P ≅ ∠X (1 arc).",
        answer: "NEI",
        explain: "SSA (Side-Side-Angle) is NOT a valid congruence theorem! Two different triangles can share the same SSA measurements.",
        svg: `
          <svg viewBox="0 0 340 200" aria-label="SSA ambiguous triangle pair">
            <rect x="6" y="6" width="328" height="188" rx="8" fill="#FAF8F4" stroke="#DDD6C7" />
            <polygon points="35,160 145,160 110,60" fill="#EAF1F8" stroke="#1B4F8A" stroke-width="2.2" />
            <polygon points="190,160 275,160 265,60" fill="#FBF0E8" stroke="#C45514" stroke-width="2.2" />
            <!-- Angle arc at P and X -->
            <path d="M58 160 A23 23 0 0 0 51 141" fill="none" stroke="#1B4F8A" stroke-width="2.2" />
            <path d="M213 160 A23 23 0 0 0 206 141" fill="none" stroke="#C45514" stroke-width="2.2" />
            <!-- 1 tick on PQ and XY -->
            <line x1="68" y1="104" x2="80" y2="114" stroke="#1B4F8A" stroke-width="2.4" />
            <line x1="223" y1="104" x2="235" y2="114" stroke="#C45514" stroke-width="2.4" />
            <!-- 2 ticks on QR and YZ -->
            <line x1="120" y1="105" x2="134" y2="101" stroke="#1B4F8A" stroke-width="2" />
            <line x1="123" y1="112" x2="137" y2="108" stroke="#1B4F8A" stroke-width="2" />
            <line x1="263" y1="105" x2="277" y2="105" stroke="#C45514" stroke-width="2" />
            <line x1="263" y1="112" x2="277" y2="112" stroke="#C45514" stroke-width="2" />
            <text x="28" y="175" font-family="JetBrains Mono, monospace" font-size="11" fill="#1B4F8A">P</text>
            <text x="110" y="50" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="#1B4F8A">Q</text>
            <text x="150" y="175" font-family="JetBrains Mono, monospace" font-size="11" fill="#1B4F8A">R</text>
            <text x="183" y="175" font-family="JetBrains Mono, monospace" font-size="11" fill="#C45514">X</text>
            <text x="265" y="50" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="#C45514">Y</text>
            <text x="282" y="175" font-family="JetBrains Mono, monospace" font-size="11" fill="#C45514">Z</text>
          </svg>
        `,
      },
      {
        title: "Truss Bay 3 · Right-Angle Fuselage Bulkhead",
        given: "Given: Right angles at ∠B and ∠E (90°), congruent hypotenuses AC ≅ DF (1 tick), and congruent vertical legs AB ≅ DE (2 ticks).",
        answer: "HL",
        explain: "For right triangles, a congruent Hypotenuse and Leg prove congruence via the HL Theorem!",
        svg: `
          <svg viewBox="0 0 340 200" aria-label="HL right triangle bulkhead pair">
            <rect x="6" y="6" width="328" height="188" rx="8" fill="#FAF8F4" stroke="#DDD6C7" />
            <polygon points="45,160 145,160 45,55" fill="#EAF1F8" stroke="#1B4F8A" stroke-width="2.2" />
            <polygon points="195,160 295,160 195,55" fill="#FBF0E8" stroke="#C45514" stroke-width="2.2" />
            <!-- Right angle boxes -->
            <rect x="45" y="144" width="16" height="16" fill="none" stroke="#132238" stroke-width="1.8" />
            <rect x="195" y="144" width="16" height="16" fill="none" stroke="#132238" stroke-width="1.8" />
            <!-- Hypotenuse 1 tick -->
            <line x1="90" y1="112" x2="101" y2="101" stroke="#1B4F8A" stroke-width="2.4" />
            <line x1="240" y1="112" x2="251" y2="101" stroke="#C45514" stroke-width="2.4" />
            <!-- Vertical leg 2 ticks -->
            <line x1="38" y1="103" x2="52" y2="103" stroke="#1B4F8A" stroke-width="2" />
            <line x1="38" y1="110" x2="52" y2="110" stroke="#1B4F8A" stroke-width="2" />
            <line x1="188" y1="103" x2="202" y2="103" stroke="#C45514" stroke-width="2" />
            <line x1="188" y1="110" x2="202" y2="110" stroke="#C45514" stroke-width="2" />
            <text x="40" y="47" font-family="JetBrains Mono, monospace" font-size="11" fill="#1B4F8A">A</text>
            <text x="36" y="176" font-family="JetBrains Mono, monospace" font-size="11" fill="#1B4F8A">B</text>
            <text x="150" y="176" font-family="JetBrains Mono, monospace" font-size="11" fill="#1B4F8A">C</text>
            <text x="190" y="47" font-family="JetBrains Mono, monospace" font-size="11" fill="#C45514">D</text>
            <text x="186" y="176" font-family="JetBrains Mono, monospace" font-size="11" fill="#C45514">E</text>
            <text x="300" y="176" font-family="JetBrains Mono, monospace" font-size="11" fill="#C45514">F</text>
          </svg>
        `,
      },
    ];

    const savedInit = getCheckpoint("geom-truss") || {};
    let idx =
      Number.isInteger(savedInit.idx) && savedInit.idx >= 0 && savedInit.idx < CASES.length
        ? savedInit.idx
        : 0;

    function renderCase() {
      const c = CASES[idx];
      setStepLabel(`Stage ${idx + 1} of 4 · ${c.title}`);
      clearFeedback();

      const options = [
        { key: "SSS", label: "SSS", desc: "All 3 corresponding sides" },
        { key: "SAS", label: "SAS", desc: "2 sides + included angle" },
        { key: "ASA", label: "ASA", desc: "2 angles + included side" },
        { key: "AAS", label: "AAS", desc: "2 angles + non-included side" },
        { key: "HL", label: "HL", desc: "Right Δ hypotenuse + leg" },
        { key: "NEI", label: "Not Congruent", desc: "SSA / AAA — insufficient" },
      ];
      const validKeys = new Set(options.map((o) => o.key));
      const cp = getCheckpoint("geom-truss") || {};
      let picked =
        cp.stage !== 2 && cp.idx === idx && validKeys.has(cp.picked) ? cp.picked : null;

      elStageHost.innerHTML = `
        <div class="lab-split">
          <div class="stage-canvas-box">
            ${c.svg}
            <p class="micro-note">${c.given}</p>
          </div>
          <div class="lab-panel">
            <h3>${c.title}</h3>
            <p class="micro-note">Select the exact congruence theorem (or flag an invalid SSA/AAA inspection):</p>
            <div class="choice-grid" id="truss-choices"></div>
            <div class="action-bar">
              <span class="micro-note">Big Ideas Geometry Ch. 5</span>
              <button type="button" class="btn-primary" id="truss-check">Certify Wing Bay</button>
            </div>
          </div>
        </div>
      `;

      const host = document.getElementById("truss-choices");
      function paint() {
        host.innerHTML = "";
        options.forEach((o) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `choice-btn${picked === o.key ? " selected" : ""}`;
          btn.innerHTML = `<strong>${o.label}</strong><span>${o.desc}</span>`;
          btn.addEventListener("click", () => {
            picked = o.key;
            playTone("click");
            saveCheckpoint(
              "geom-truss",
              { stage: 1, idx, picked },
              `Stage ${idx + 1} of 4 · Truss Bay ${idx + 1}`
            );
            paint();
          });
          host.appendChild(btn);
        });
      }

      document.getElementById("truss-check").addEventListener("click", () => {
        if (!picked) {
          playTone("err");
          showFeedback("warn", "Select a congruence classification first.");
          return;
        }
        if (picked === c.answer) {
          playTone("ok");
          if (idx < CASES.length - 1) {
            saveCheckpoint(
              "geom-truss",
              { stage: 1, idx: idx + 1, picked: null },
              `Stage ${idx + 2} of 4 · Truss Bay ${idx + 2}`
            );
          } else {
            saveCheckpoint(
              "geom-truss",
              { stage: 2, spar: 3, extDraft: "" },
              "Stage 4 of 4 · Triangle Inequality"
            );
          }
          showFeedback("ok", `Certified! ${c.explain}`, {
            label: idx < CASES.length - 1 ? "Next Wing Bay →" : "Final Truss Inequality Check →",
            onClick: () => {
              if (idx < CASES.length - 1) { idx++; renderCase(); }
              else renderInequalityStage();
            },
          });
        } else {
          playTone("err");
          showFeedback("err", `Not ${picked}. Re-check whether the marked angle is INCLUDED between the two sides or if the triangles are right triangles.`);
        }
      });

      paint();
    }

    function renderInequalityStage() {
      setStepLabel("Stage 4 of 4 · Triangle Inequality & Exterior Angle");
      clearFeedback();

      const cp2 = getCheckpoint("geom-truss") || {};
      let spar = Number.isFinite(Number(cp2.spar)) ? Math.min(20, Math.max(2, Number(cp2.spar))) : 3;
      const extDraft = typeof cp2.extDraft === "string" ? cp2.extDraft : "";

      const persistIneq = () => {
        const extEl = document.getElementById("inp-ext");
        saveCheckpoint(
          "geom-truss",
          { stage: 2, spar, extDraft: extEl ? String(extEl.value).slice(0, 16) : "" },
          `Stage 4 of 4 · Strut ${spar} cm`
        );
      };

      elStageHost.innerHTML = `
        <div class="lab-split">
          <div class="stage-canvas-box">
            <svg id="ineq-svg" viewBox="0 0 340 200" aria-label="Triangle inequality wing strut check"></svg>
            <div class="equation-box">Strut A = 7 cm · Strut B = 11 cm · Remote Interior Angles = 48° &amp; 67°</div>
          </div>
          <div class="lab-panel">
            <h3>Ch. 6 · Triangle Inequality &amp; Exterior Angle</h3>
            <div class="control-group">
              <div class="control-label-row">
                <label for="rng-spar">1. Select valid 3rd Strut Length (s)</label>
                <span id="val-spar" class="mono">3 cm</span>
              </div>
              <input id="rng-spar" type="range" min="2" max="20" step="1" value="3" />
              <p class="micro-note" id="spar-status">Status: Cannot close triangle (7 + 3 &le; 11).</p>
            </div>
            <div class="control-group" style="margin-top:14px;">
              <div class="control-label-row">
                <label for="inp-ext">2. Exterior Angle (remote interiors 48° &amp; 67°)</label>
              </div>
              <input id="inp-ext" type="number" placeholder="Enter degrees" />
            </div>
            <div class="action-bar">
              <span class="micro-note">Triangle Inequality: |a − b| &lt; s &lt; a + b</span>
              <button type="button" class="btn-primary" id="btn-ineq-verify">Complete Wing Inspection</button>
            </div>
          </div>
        </div>
      `;

      const rng = document.getElementById("rng-spar");
      const inpExt = document.getElementById("inp-ext");
      rng.value = String(spar);
      inpExt.value = extDraft;
      const valEl = document.getElementById("val-spar");
      const statusEl = document.getElementById("spar-status");
      const svg = document.getElementById("ineq-svg");

      function update() {
        valEl.textContent = `${spar} cm`;
        const valid = spar > 4 && spar < 18;
        statusEl.textContent = valid
          ? `Valid! 4 cm < ${spar} cm < 18 cm closes a rigid truss.`
          : spar <= 4
          ? `Too short! 7 + ${spar} = ${7 + spar} ≤ 11 cm — struts cannot meet.`
          : `Too long! 7 + 11 = 18 ≤ ${spar} cm — struts cannot reach across.`;
        statusEl.style.color = valid ? "#0F6E61" : "#991B1B";

        svg.innerHTML = `
          <rect x="6" y="6" width="328" height="188" rx="8" fill="#FAF8F4" stroke="#DDD6C7" />
          ${
            valid
              ? `<polygon points="60,158 265,158 ${60 + Math.min(185, Math.max(40, spar * 11))},62"
                          fill="#E6F4F1" stroke="#0F6E61" stroke-width="2.4" />
                 <text x="165" y="176" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="#0F6E61">RIGID TRIANGLE FORMED (s = ${spar} cm)</text>`
              : `<line x1="60" y1="158" x2="265" y2="158" stroke="#991B1B" stroke-width="2.6" />
                 <line x1="60" y1="158" x2="${60 + spar * 7}" y2="122" stroke="#1B4F8A" stroke-width="2.4" stroke-dasharray="4 3" />
                 <line x1="265" y1="158" x2="195" y2="122" stroke="#C45514" stroke-width="2.4" stroke-dasharray="4 3" />
                 <text x="165" y="176" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="#991B1B">OPEN / COLLAPSED TRUSS (s = ${spar} cm)</text>`
          }
          <text x="165" y="30" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="#132238">A = 7 cm · B = 11 cm · s = ${spar} cm</text>
        `;
      }

      rng.addEventListener("input", () => { spar = Number(rng.value); persistIneq(); update(); });
      inpExt.addEventListener("input", () => { persistIneq(); });

      document.getElementById("btn-ineq-verify").addEventListener("click", () => {
        const ext = Number(inpExt.value);
        const sparOk = spar > 4 && spar < 18;
        const extOk = ext === 115;
        if (sparOk && extOk) {
          completeMission(
            "geom-truss",
            `FAA Wing Truss Certified! Valid spar ${spar} cm (4 < s < 18) and Exterior Angle = 48° + 67° = 115°.`
          );
        } else {
          playTone("err");
          const msgs = [];
          if (!sparOk) msgs.push("3rd strut must satisfy 4 < s < 18 cm");
          if (!extOk) msgs.push("Exterior Angle Theorem: exterior angle equals sum of the two remote interior angles (48° + 67°)");
          showFeedback("err", msgs.join(" · "));
        }
      });

      update();
    }

    if (savedInit.stage === 2) renderInequalityStage();
    else renderCase();
  }

  /* =========================================================================
   * BAY 03 — ORBITAL BIO-POD (SCI221 Honors Biology S1 · WSSLS HS-LS1)
   * ========================================================================= */

  /* --- Mission 3.1: Membrane Airlock & Osmosis Control (HS-LS1-3) --- */
  function runBioMembraneMission() {
    const savedInit = getCheckpoint("bio-membrane") || {};

    function renderStage1() {
      setStepLabel("Stage 1 of 2 · Osmosis & Tonicity");
      clearFeedback();

      const cp1 = getCheckpoint("bio-membrane") || {};
      let extSolute = Number.isFinite(Number(cp1.extSolute))
        ? Math.min(9, Math.max(0, Number(cp1.extSolute)))
        : 0.5;
      const INT_SOLUTE = 3.0;

      const persistStage1 = () => {
        saveCheckpoint(
          "bio-membrane",
          { stage: 1, extSolute },
          `Stage 1 of 2 · ${extSolute.toFixed(1)}% NaCl`
        );
      };

      elStageHost.innerHTML = `
        <div class="lab-split">
          <div class="stage-canvas-box">
            <svg id="osmosis-svg" viewBox="0 0 340 220" aria-label="Cell osmosis tonicity chamber"></svg>
            <div class="equation-box" id="osmosis-readout">Intracellular Solute: 3.0% NaCl</div>
          </div>
          <div class="lab-panel">
            <h3>Stabilize Orbital Algae Culture (Homeostasis)</h3>
            <p class="micro-note">Water moves across a semi-permeable membrane from low solute (high water) toward high solute (low water). Tune extracellular NaCl to reach <strong>isotonic equilibrium</strong>.</p>
            <div class="control-group" style="margin-top:12px;">
              <div class="control-label-row">
                <label for="rng-nacl">Extracellular Bath Concentration</label>
                <span id="val-nacl" class="mono">0.5% NaCl</span>
              </div>
              <input id="rng-nacl" type="range" min="0" max="9" step="0.5" value="0.5" />
            </div>
            <div class="telemetry-list" id="osmosis-status"></div>
            <div class="action-bar">
              <span class="micro-note">Target: Isotonic (2.5%–3.5% NaCl)</span>
              <button type="button" class="btn-primary" id="btn-lock-osmosis">Lock Homeostasis</button>
            </div>
          </div>
        </div>
      `;

      const rng = document.getElementById("rng-nacl");
      rng.value = String(extSolute);
      const valEl = document.getElementById("val-nacl");
      const svg = document.getElementById("osmosis-svg");
      const statusHost = document.getElementById("osmosis-status");

      function update() {
        valEl.textContent = `${extSolute.toFixed(1)}% NaCl`;
        const diff = extSolute - INT_SOLUTE;
        let stateName = "ISOTONIC · Dynamic Equilibrium";
        let color = "#0F6E61";
        let rx = 62;
        let ry = 48;
        let arrowText = "H₂O In ⇌ H₂O Out (Balanced)";

        if (diff < -0.5) {
          stateName = "HYPOTONIC · Swelling / Lysis Risk!";
          color = "#B91C1C";
          rx = Math.min(88, 62 + Math.abs(diff) * 9);
          ry = Math.min(68, 48 + Math.abs(diff) * 7);
          arrowText = "Net H₂O Rushes INTO Cell →";
        } else if (diff > 0.5) {
          stateName = "HYPERTONIC · Crenation / Shrinking!";
          color = "#C45514";
          rx = Math.max(36, 62 - diff * 5);
          ry = Math.max(26, 48 - diff * 4);
          arrowText = "← Net H₂O Leaves Cell";
        }

        svg.innerHTML = `
          <rect x="6" y="6" width="328" height="208" rx="8" fill="#EEF6F5" stroke="#B7D6D0" />
          <ellipse cx="170" cy="112" rx="${rx}" ry="${ry}" fill="#FFFFFF" stroke="${color}" stroke-width="3" />
          <ellipse cx="170" cy="112" rx="${rx * 0.72}" ry="${ry * 0.68}" fill="#E6F4F1" stroke="${color}" stroke-width="1.2" stroke-dasharray="4 3" />
          <circle cx="155" cy="108" r="10" fill="#0F6E61" opacity="0.85" />
          <text x="170" y="28" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700" fill="${color}">${stateName}</text>
          <text x="170" y="198" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="#132238">${arrowText}</text>
        `;

        const isOk = Math.abs(diff) <= 0.5;
        statusHost.innerHTML = `
          <div class="gauge-row">
            <div class="gauge-head"><span>Cell Membrane Integrity</span><span class="mono">${isOk ? "STABLE ✓" : "STRESSED ✗"}</span></div>
            <div class="gauge-bar"><div class="gauge-fill ${isOk ? "gauge-pass" : "gauge-fail"}" style="width:${isOk ? 100 : 35}%"></div></div>
          </div>
        `;
      }

      rng.addEventListener("input", () => { extSolute = Number(rng.value); persistStage1(); update(); });

      document.getElementById("btn-lock-osmosis").addEventListener("click", () => {
        if (Math.abs(extSolute - INT_SOLUTE) <= 0.5) {
          playTone("ok");
          saveCheckpoint(
            "bio-membrane",
            { stage: 2, picks: { m1: null, m2: null, m3: null, m4: null } },
            "Stage 2 of 2 · Transport Router"
          );
          showFeedback(
            "ok",
            "Isotonic homeostasis achieved! Equal solute concentration keeps water flowing in and out at equal rates.",
            { label: "Route Membrane Channels →", onClick: renderStage2 }
          );
        } else {
          playTone("err");
          showFeedback(
            "err",
            extSolute < INT_SOLUTE
              ? "Hypotonic bath! Extracellular solute is too low, so water floods into the cell."
              : "Hypertonic bath! Extracellular solute is too high, pulling water out of the cell."
          );
        }
      });

      update();
    }

    function renderStage2() {
      setStepLabel("Stage 2 of 2 · Membrane Transport Router");
      clearFeedback();

      const ITEMS = [
        { id: "m1", mol: "O₂ (Oxygen Gas)", clue: "Small, nonpolar molecule moving HIGH → LOW concentration", ans: "simple" },
        { id: "m2", mol: "H₂O (Water)", clue: "Polar water molecules diffusing rapidly through specialized pores", ans: "osmosis" },
        { id: "m3", mol: "C₆H₁₂O₆ (Glucose)", clue: "Large polar sugar moving HIGH → LOW without ATP", ans: "facilitated" },
        { id: "m4", mol: "Na⁺ (Sodium Ions)", clue: "Pumped AGAINST gradient (LOW → HIGH) using cellular energy", ans: "active" },
      ];
      const validKeys = new Set(["simple", "osmosis", "facilitated", "active"]);
      const cp2 = getCheckpoint("bio-membrane") || {};
      const sp = cp2.picks && typeof cp2.picks === "object" ? cp2.picks : {};
      const picks = {
        m1: validKeys.has(sp.m1) ? sp.m1 : null,
        m2: validKeys.has(sp.m2) ? sp.m2 : null,
        m3: validKeys.has(sp.m3) ? sp.m3 : null,
        m4: validKeys.has(sp.m4) ? sp.m4 : null,
      };

      const persistStage2 = () => {
        const count = Object.values(picks).filter(Boolean).length;
        saveCheckpoint(
          "bio-membrane",
          { stage: 2, picks: { ...picks } },
          `Stage 2 of 2 · ${count}/4 Molecules`
        );
      };

      elStageHost.innerHTML = `
        <div class="lab-panel">
          <h3>Assign Each Molecule to Its Phospholipid Bilayer Mechanism</h3>
          <div id="bio-trans-host" style="display:flex;flex-direction:column;gap:12px;margin-top:12px;"></div>
          <div class="action-bar">
            <span class="micro-note">Passive = no ATP (high → low) · Active = requires ATP (low → high)</span>
            <button type="button" class="btn-primary" id="btn-trans-check">Verify Membrane Routing</button>
          </div>
        </div>
      `;

      const host = document.getElementById("bio-trans-host");
      const opts = [
        { key: "simple", label: "Simple Diffusion" },
        { key: "osmosis", label: "Osmosis (Aquaporin)" },
        { key: "facilitated", label: "Facilitated Diffusion" },
        { key: "active", label: "Active Transport (+ATP)" },
      ];

      function paint() {
        host.innerHTML = "";
        ITEMS.forEach((it) => {
          const row = document.createElement("div");
          row.style.cssText = "background:#fff;border:1px solid #d6cfc0;border-radius:8px;padding:12px;";
          row.innerHTML = `
            <div style="font-weight:700;font-size:14px;">${it.mol}</div>
            <div class="micro-note" style="margin:2px 0 8px;">${it.clue}</div>
            <div class="inline-flex"></div>
          `;
          const btns = row.querySelector(".inline-flex");
          opts.forEach((o) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = `btn-small${picks[it.id] === o.key ? " active" : ""}`;
            b.textContent = o.label;
            b.addEventListener("click", () => {
              picks[it.id] = o.key;
              playTone("click");
              persistStage2();
              paint();
            });
            btns.appendChild(b);
          });
          host.appendChild(row);
        });
      }

      document.getElementById("btn-trans-check").addEventListener("click", () => {
        if (Object.values(picks).includes(null)) {
          playTone("err");
          showFeedback("warn", "Choose a transport pathway for all 4 molecules.");
          return;
        }
        if (ITEMS.every((it) => picks[it.id] === it.ans)) {
          completeMission(
            "bio-membrane",
            "Membrane Airlock Certified! Isotonic homeostasis and passive vs. active transport verified."
          );
        } else {
          playTone("err");
          showFeedback("err", "Check gradient & polarity: O₂ = Simple Diffusion, H₂O = Osmosis, Glucose = Facilitated Diffusion, Na⁺ low→high = Active Transport (+ATP).");
        }
      });

      paint();
    }

    if (savedInit.stage === 2) renderStage2();
    else renderStage1();
  }

  /* --- Mission 3.2: Closed-Loop Photosynthesis & Cellular Respiration Reactor --- */
  function runBioReactorMission() {
    const savedInit = getCheckpoint("bio-reactor") || {};

    function renderStage1() {
      setStepLabel("Stage 1 of 2 · Organelle Energy Coupling");
      clearFeedback();

      const QUESTIONS = [
        {
          id: "q1",
          q: "1. Which organelle converts 6CO₂ + 6H₂O + Light Energy into C₆H₁₂O₆ (Glucose) + 6O₂?",
          opts: ["Chloroplast", "Mitochondrion", "Ribosome"],
          ans: "Chloroplast",
        },
        {
          id: "q2",
          q: "2. Which organelle breaks down C₆H₁₂O₆ + 6O₂ during aerobic cellular respiration to generate ATP + 6CO₂ + 6H₂O?",
          opts: ["Golgi Apparatus", "Mitochondrion", "Chloroplast"],
          ans: "Mitochondrion",
        },
        {
          id: "q3",
          q: "3. Why do photosynthesis and cellular respiration form a sustainable closed loop in a spacecraft?",
          opts: [
            "The products of photosynthesis (glucose + O₂) are the reactants of cellular respiration, and vice versa (CO₂ + H₂O).",
            "Both processes create energy out of nothing without sunlight.",
            "Mitochondria produce oxygen directly from sunlight.",
          ],
          ans: "The products of photosynthesis (glucose + O₂) are the reactants of cellular respiration, and vice versa (CO₂ + H₂O).",
        },
      ];
      const cp1 = getCheckpoint("bio-reactor") || {};
      const sp = cp1.picks && typeof cp1.picks === "object" ? cp1.picks : {};
      const picks = {
        q1: QUESTIONS[0].opts.includes(sp.q1) ? sp.q1 : null,
        q2: QUESTIONS[1].opts.includes(sp.q2) ? sp.q2 : null,
        q3: QUESTIONS[2].opts.includes(sp.q3) ? sp.q3 : null,
      };

      const persistStage1 = () => {
        const count = Object.values(picks).filter(Boolean).length;
        saveCheckpoint(
          "bio-reactor",
          { stage: 1, picks: { ...picks } },
          `Stage 1 of 2 · ${count}/3 Checks`
        );
      };

      elStageHost.innerHTML = `
        <div class="lab-panel">
          <h3>Couple the Orbital Carbon-Oxygen Cycle (WSSLS HS-LS1-5 &amp; HS-LS1-7)</h3>
          <div class="equation-box">
            Photosynthesis: 6CO₂ + 6H₂O + Light &rarr; C₆H₁₂O₆ + 6O₂ &nbsp;&nbsp;|&nbsp;&nbsp; Respiration: C₆H₁₂O₆ + 6O₂ &rarr; 6CO₂ + 6H₂O + ATP
          </div>
          <div id="bio-cycle-qs" style="display:flex;flex-direction:column;gap:12px;margin-top:12px;"></div>
          <div class="action-bar">
            <span class="micro-note">Answer all 3 organelle coupling checks to activate the reactor.</span>
            <button type="button" class="btn-primary" id="btn-cycle-next">Activate Bio-Reactor</button>
          </div>
        </div>
      `;

      const host = document.getElementById("bio-cycle-qs");
      function paint() {
        host.innerHTML = "";
        QUESTIONS.forEach((item) => {
          const box = document.createElement("div");
          box.style.cssText = "background:#fff;border:1px solid #d6cfc0;border-radius:8px;padding:12px;";
          box.innerHTML = `<div style="font-weight:700;font-size:14px;margin-bottom:8px;">${item.q}</div><div class="inline-flex"></div>`;
          const row = box.querySelector(".inline-flex");
          item.opts.forEach((opt) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = `btn-small${picks[item.id] === opt ? " active" : ""}`;
            b.textContent = opt;
            b.addEventListener("click", () => {
              picks[item.id] = opt;
              playTone("click");
              persistStage1();
              paint();
            });
            row.appendChild(b);
          });
          host.appendChild(box);
        });
      }

      document.getElementById("btn-cycle-next").addEventListener("click", () => {
        if (Object.values(picks).includes(null)) {
          playTone("err");
          showFeedback("warn", "Complete all 3 energy-coupling questions first.");
          return;
        }
        if (QUESTIONS.every((x) => picks[x.id] === x.ans)) {
          playTone("ok");
          saveCheckpoint(
            "bio-reactor",
            { stage: 2, lightPct: 30, tanks: 2 },
            "Stage 2 of 2 · Live Reactor"
          );
          showFeedback("ok", "Energy cycle verified! Now balance the live orbital Chlorella photo-bioreactor.", {
            label: "Open Live Reactor Controls →",
            onClick: renderStage2,
          });
        } else {
          playTone("err");
          showFeedback("err", "Review the balanced equations above: Chloroplasts run photosynthesis; Mitochondria run cellular respiration; their outputs feed each other.");
        }
      });

      paint();
    }

    function renderStage2() {
      setStepLabel("Stage 2 of 2 · Live Orbital Equilibrium");
      clearFeedback();

      const cp2 = getCheckpoint("bio-reactor") || {};
      let lightPct = Number.isFinite(Number(cp2.lightPct))
        ? Math.min(100, Math.max(10, Number(cp2.lightPct)))
        : 30;
      let tanks = Number.isFinite(Number(cp2.tanks))
        ? Math.min(6, Math.max(1, Number(cp2.tanks)))
        : 2;

      const persistStage2 = () => {
        saveCheckpoint(
          "bio-reactor",
          { stage: 2, lightPct, tanks },
          `Stage 2 of 2 · ${lightPct}% LED · ${tanks} Tanks`
        );
      };

      elStageHost.innerHTML = `
        <div class="lab-split">
          <div class="stage-canvas-box">
            <svg id="reactor-svg" viewBox="0 0 360 220" aria-label="Orbital algae photo-bioreactor loop"></svg>
            <div class="equation-box">Crew of 4 Demand: 120 units O₂/hr · Safe Cabin O₂: 19.5%–23.5% · CO₂ &lt; 0.50%</div>
          </div>
          <div class="lab-panel">
            <h3>Balance Cabin Atmosphere (4 Astronauts)</h3>
            <p class="micro-note">Tune LED grow-light intensity and Chlorella algae tank count so photosynthetic O₂ output matches crew mitochondrial respiration without overheating power limits (&le; 320 W).</p>
            <div class="control-group" style="margin-top:12px;">
              <div class="control-label-row"><label for="rng-light">LED Grow-Light Intensity</label><span id="val-light" class="mono">30%</span></div>
              <input id="rng-light" type="range" min="10" max="100" step="5" value="30" />
            </div>
            <div class="control-group">
              <div class="control-label-row"><label for="rng-tanks">Active Chlorella Algae Tanks</label><span id="val-tanks" class="mono">2 tanks</span></div>
              <input id="rng-tanks" type="range" min="1" max="6" step="1" value="2" />
            </div>
            <div class="telemetry-list" id="reactor-telemetry"></div>
            <div class="action-bar">
              <span class="micro-note">Stabilize O₂, CO₂, and Power Draw.</span>
              <button type="button" class="btn-primary" id="btn-reactor-lock">Certify Life Support</button>
            </div>
          </div>
        </div>
      `;

      const rngLight = document.getElementById("rng-light");
      const rngTanks = document.getElementById("rng-tanks");
      rngLight.value = String(lightPct);
      rngTanks.value = String(tanks);
      const svg = document.getElementById("reactor-svg");
      const telemetry = document.getElementById("reactor-telemetry");

      function compute() {
        // Photosynthesis rate scales with light (diminishing slightly above 80%) * tanks
        const effLight = lightPct <= 80 ? lightPct : 80 + (lightPct - 80) * 0.4;
        const o2Prod = Math.round((effLight / 100) * tanks * 44);
        const crewDemand = 120;
        const delta = o2Prod - crewDemand;
        const cabinO2 = Number(Math.max(14, Math.min(28, 21.0 + delta * 0.045)).toFixed(1));
        const cabinCO2 = Number(Math.max(0.04, 0.35 - delta * 0.008).toFixed(2));
        const watts = Math.round(lightPct * 2.1 + tanks * 28);
        return { o2Prod, cabinO2, cabinCO2, watts };
      }

      function update() {
        document.getElementById("val-light").textContent = `${lightPct}%`;
        document.getElementById("val-tanks").textContent = `${tanks} tanks`;
        const { o2Prod, cabinO2, cabinCO2, watts } = compute();

        const o2Ok = cabinO2 >= 19.5 && cabinO2 <= 23.5;
        const co2Ok = cabinCO2 <= 0.5;
        const pwrOk = watts <= 320;

        svg.innerHTML = `
          <rect x="6" y="6" width="348" height="208" rx="8" fill="#FAF8F4" stroke="#DDD6C7" />
          <!-- Chloroplast Chamber -->
          <rect x="26" y="48" width="122" height="114" rx="10" fill="#E6F4F1" stroke="#0F6E61" stroke-width="2" />
          <text x="87" y="72" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="13" font-weight="700" fill="#0F6E61">ALGAE POD</text>
          <text x="87" y="92" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#132238">${tanks} Tanks · ${lightPct}% LED</text>
          <text x="87" y="114" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="#0F6E61">O₂ Out: ${o2Prod}/hr</text>
          <text x="87" y="142" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" fill="#435266">Chloroplasts</text>

          <!-- Crew Cabin -->
          <rect x="212" y="48" width="122" height="114" rx="10" fill="#EAF1F8" stroke="#1B4F8A" stroke-width="2" />
          <text x="273" y="72" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="13" font-weight="700" fill="#1B4F8A">CREW CABIN</text>
          <text x="273" y="92" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#132238">4 Astronauts</text>
          <text x="273" y="114" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="#1B4F8A">O₂ Need: 120/hr</text>
          <text x="273" y="142" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" fill="#435266">Mitochondria</text>

          <!-- Coupling Arrows -->
          <path d="M150 82 H208" stroke="#0F6E61" stroke-width="2.4" />
          <polygon points="208,82 200,77 200,87" fill="#0F6E61" />
          <text x="180" y="74" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#0F6E61">O₂ + C₆H₁₂O₆</text>

          <path d="M210 130 H152" stroke="#C45514" stroke-width="2.4" />
          <polygon points="152,130 160,125 160,135" fill="#C45514" />
          <text x="180" y="146" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#C45514">CO₂ + H₂O</text>

          <text x="180" y="196" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="#132238">
            Cabin O₂: ${cabinO2}% · CO₂: ${cabinCO2}% · Solar Load: ${watts} W
          </text>
        `;

        telemetry.innerHTML = `
          <div class="gauge-row">
            <div class="gauge-head"><span>Cabin O₂ (Target 19.5%–23.5%)</span><span class="mono">${cabinO2}% ${o2Ok ? "✓" : "✗"}</span></div>
            <div class="gauge-bar"><div class="gauge-fill ${o2Ok ? "gauge-pass" : "gauge-fail"}" style="width:${Math.min(100, (cabinO2 / 28) * 100)}%"></div></div>
          </div>
          <div class="gauge-row">
            <div class="gauge-head"><span>Cabin CO₂ (Max 0.50%)</span><span class="mono">${cabinCO2}% ${co2Ok ? "✓" : "✗"}</span></div>
            <div class="gauge-bar"><div class="gauge-fill ${co2Ok ? "gauge-pass" : "gauge-fail"}" style="width:${Math.min(100, (cabinCO2 / 1.2) * 100)}%"></div></div>
          </div>
          <div class="gauge-row">
            <div class="gauge-head"><span>Solar Array Power Draw (Max 320 W)</span><span class="mono">${watts} W ${pwrOk ? "✓" : "✗"}</span></div>
            <div class="gauge-bar"><div class="gauge-fill ${pwrOk ? "gauge-pass" : "gauge-fail"}" style="width:${Math.min(100, (watts / 400) * 100)}%"></div></div>
          </div>
        `;
        return o2Ok && co2Ok && pwrOk;
      }

      rngLight.addEventListener("input", () => { lightPct = Number(rngLight.value); persistStage2(); update(); });
      rngTanks.addEventListener("input", () => { tanks = Number(rngTanks.value); persistStage2(); update(); });

      document.getElementById("btn-reactor-lock").addEventListener("click", () => {
        if (update()) {
          const { cabinO2, cabinCO2, watts } = compute();
          completeMission(
            "bio-reactor",
            `Orbital Life Support Certified! Stable closed-loop equilibrium at ${cabinO2}% O₂, ${cabinCO2}% CO₂, and ${watts} W.`
          );
        } else {
          playTone("err");
          showFeedback("err", "Atmosphere or power draw out of bounds — balance light intensity and tank count so O₂ production sits close to 120/hr without exceeding 320 W.");
        }
      });

      update();
    }

    if (savedInit.stage === 2) renderStage2();
    else renderStage1();
  }

  /* --- Mission 3.3: Radiation Mitosis Scanner (HS-LS1-4) --- */
  function runBioMitosisMission() {
    const savedInit = getCheckpoint("bio-mitosis") || {};

    function renderStage1() {
      setStepLabel("Stage 1 of 2 · Mitosis Phase Sequence");
      clearFeedback();

      const PHASES = [
        { id: "Prophase", clue: "Chromatin condenses into X-shaped chromosomes; nuclear envelope breaks down." },
        { id: "Metaphase", clue: "Chromosomes line up along the cell's middle (metaphase plate)." },
        { id: "Anaphase", clue: "Spindle fibers pull sister chromatids apart toward opposite poles." },
        { id: "Telophase", clue: "Two new nuclear envelopes reform around separated chromosome sets." },
        { id: "Cytokinesis", clue: "Cytoplasm pinches and divides into two genetically identical daughter cells." },
      ];
      const shuffled = [PHASES[2], PHASES[0], PHASES[4], PHASES[1], PHASES[3]];
      const validIds = new Set(PHASES.map((p) => p.id));
      const cp1 = getCheckpoint("bio-mitosis") || {};
      const slots =
        Array.isArray(cp1.slots) && cp1.slots.length === 5
          ? cp1.slots.map((v) => (validIds.has(v) ? v : null))
          : [null, null, null, null, null];

      const persistStage1 = () => {
        const filled = slots.filter(Boolean).length;
        saveCheckpoint(
          "bio-mitosis",
          { stage: 1, slots: [...slots] },
          `Stage 1 of 2 · ${filled}/5 Phases`
        );
      };

      elStageHost.innerHTML = `
        <div class="lab-panel">
          <h3>Sequence Mitosis &amp; Cell Division (PMAT + Cytokinesis)</h3>
          <p class="micro-note">Click the microscope observations in exact chronological order from Prophase through Cytokinesis.</p>
          <div class="slot-list" id="mito-slots"></div>
          <div class="choice-grid" id="mito-bank"></div>
          <div class="action-bar">
            <button type="button" class="btn-secondary" id="mito-clear">Reset Sequence</button>
            <button type="button" class="btn-primary" id="mito-check">Verify Mitosis Order</button>
          </div>
        </div>
      `;

      const slotsHost = document.getElementById("mito-slots");
      const bankHost = document.getElementById("mito-bank");

      function paint() {
        slotsHost.innerHTML = "";
        slots.forEach((val, i) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `seq-slot${val ? " filled" : ""}`;
          btn.innerHTML = `<span class="seq-slot-num">STAGE 0${i + 1}</span><span class="seq-slot-val">${val || "Select phase..."}</span>`;
          btn.addEventListener("click", () => {
            if (slots[i]) {
              slots[i] = null;
              persistStage1();
              paint();
            }
          });
          slotsHost.appendChild(btn);
        });

        bankHost.innerHTML = "";
        shuffled.forEach((p) => {
          const used = slots.includes(p.id);
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "choice-btn";
          btn.disabled = used;
          btn.style.opacity = used ? "0.45" : "1";
          btn.innerHTML = `<strong>${p.id}</strong><span>${p.clue}</span>`;
          btn.addEventListener("click", () => {
            const idx = slots.indexOf(null);
            if (idx !== -1) {
              slots[idx] = p.id;
              playTone("click");
              persistStage1();
              paint();
            }
          });
          bankHost.appendChild(btn);
        });
      }

      document.getElementById("mito-clear").addEventListener("click", () => {
        slots.fill(null);
        clearFeedback();
        persistStage1();
        paint();
      });

      document.getElementById("mito-check").addEventListener("click", () => {
        if (slots.includes(null)) {
          playTone("err");
          showFeedback("warn", "Fill all 5 mitotic stages before verifying.");
          return;
        }
        const ok = slots.every((v, i) => v === PHASES[i].id);
        if (ok) {
          playTone("ok");
          saveCheckpoint(
            "bio-mitosis",
            { stage: 2, picks: { s1: null, s2: null, s3: null } },
            "Stage 2 of 2 · Checkpoint Scanner"
          );
          showFeedback("ok", "PMAT + Cytokinesis verified! Now inspect cells at orbital radiation checkpoints.", {
            label: "Open Checkpoint Scanner →",
            onClick: renderStage2,
          });
        } else {
          playTone("err");
          showFeedback("err", "Check the PMAT mnemonic: Prophase (condense) → Metaphase (middle) → Anaphase (apart) → Telophase (two nuclei) → Cytokinesis (split).");
        }
      });

      paint();
    }

    function renderStage2() {
      setStepLabel("Stage 2 of 2 · Cell-Cycle Checkpoint Officer");
      clearFeedback();

      const SCANS = [
        {
          id: "s1",
          title: "Scan A · G2 Checkpoint (Post-DNA Replication)",
          finding: "Cosmic radiation caused a double-strand DNA break on Chromosome 7 after S-phase.",
          ans: "repair",
          svg: `<svg viewBox="0 0 180 110"><rect x="4" y="4" width="172" height="102" rx="8" fill="#FAF8F4" stroke="#DDD6C7"/><circle cx="90" cy="55" r="38" fill="#FEECEC" stroke="#991B1B" stroke-width="2"/><path d="M68 45 L85 60 M96 45 L112 60" stroke="#991B1B" stroke-width="3"/><text x="90" y="96" text-anchor="middle" font-family="JetBrains Mono" font-size="9.5" fill="#991B1B">DNA BREAK DETECTED</text></svg>`,
        },
        {
          id: "s2",
          title: "Scan B · M Checkpoint (Metaphase Plate)",
          finding: "All sister chromatids aligned neatly at the equator; every kinetochore attached to spindle fibers.",
          ans: "approve",
          svg: `<svg viewBox="0 0 180 110"><rect x="4" y="4" width="172" height="102" rx="8" fill="#FAF8F4" stroke="#DDD6C7"/><ellipse cx="90" cy="55" rx="54" ry="38" fill="#E6F4F1" stroke="#0F6E61" stroke-width="2"/><line x1="42" y1="55" x2="138" y2="55" stroke="#0F6E61" stroke-dasharray="3 2"/><line x1="90" y1="30" x2="90" y2="80" stroke="#132238" stroke-width="3"/><text x="90" y="96" text-anchor="middle" font-family="JetBrains Mono" font-size="9.5" fill="#0F6E61">ALL SPINDLES LOCKED</text></svg>`,
        },
        {
          id: "s3",
          title: "Scan C · M Checkpoint (Spindle Assembly)",
          finding: "One chromosome pair is NOT attached to a left-pole spindle fiber — division now would cause uneven chromosomes.",
          ans: "halt",
          svg: `<svg viewBox="0 0 180 110"><rect x="4" y="4" width="172" height="102" rx="8" fill="#FAF8F4" stroke="#DDD6C7"/><ellipse cx="90" cy="55" rx="54" ry="38" fill="#FEF3C7" stroke="#92400E" stroke-width="2"/><line x1="42" y1="55" x2="88" y2="42" stroke="#0F6E61" stroke-width="1.6"/><line x1="138" y1="55" x2="92" y2="66" stroke="#92400E" stroke-width="1.6" stroke-dasharray="3 2"/><circle cx="90" cy="66" r="5" fill="#991B1B"/><text x="90" y="96" text-anchor="middle" font-family="JetBrains Mono" font-size="9.5" fill="#92400E">UNATTACHED KINETOCHORE</text></svg>`,
        },
      ];
      const validKeys = new Set(["approve", "repair", "halt"]);
      const cp2 = getCheckpoint("bio-mitosis") || {};
      const sp = cp2.picks && typeof cp2.picks === "object" ? cp2.picks : {};
      const picks = {
        s1: validKeys.has(sp.s1) ? sp.s1 : null,
        s2: validKeys.has(sp.s2) ? sp.s2 : null,
        s3: validKeys.has(sp.s3) ? sp.s3 : null,
      };

      const persistStage2 = () => {
        const count = Object.values(picks).filter(Boolean).length;
        saveCheckpoint(
          "bio-mitosis",
          { stage: 2, picks: { ...picks } },
          `Stage 2 of 2 · ${count}/3 Scans`
        );
      };

      elStageHost.innerHTML = `
        <div class="lab-panel">
          <h3>Inspect 3 Tissue Samples &amp; Issue Checkpoint Commands</h3>
          <div id="checkpoint-host" style="display:flex;flex-direction:column;gap:12px;margin-top:12px;"></div>
          <div class="action-bar">
            <span class="micro-note">Checkpoints prevent mutations and uncontrolled cancer division.</span>
            <button type="button" class="btn-primary" id="btn-cp-submit">Log Checkpoint Decisions</button>
          </div>
        </div>
      `;

      const host = document.getElementById("checkpoint-host");
      const actions = [
        { key: "approve", label: "Approve Division" },
        { key: "repair", label: "Pause for DNA Repair (p53)" },
        { key: "halt", label: "Halt Anaphase (Spindle Check)" },
      ];

      function paint() {
        host.innerHTML = "";
        SCANS.forEach((sc) => {
          const card = document.createElement("div");
          card.style.cssText = "background:#fff;border:1px solid #d6cfc0;border-radius:8px;padding:12px;display:grid;grid-template-columns:160px 1fr;gap:14px;align-items:center;";
          card.innerHTML = `
            <div>${sc.svg}</div>
            <div>
              <div style="font-weight:700;font-size:14px;">${sc.title}</div>
              <div class="micro-note" style="margin:3px 0 10px;">${sc.finding}</div>
              <div class="inline-flex"></div>
            </div>
          `;
          const btns = card.querySelector(".inline-flex");
          actions.forEach((a) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = `btn-small${picks[sc.id] === a.key ? " active" : ""}`;
            b.textContent = a.label;
            b.addEventListener("click", () => {
              picks[sc.id] = a.key;
              playTone("click");
              persistStage2();
              paint();
            });
            btns.appendChild(b);
          });
          host.appendChild(card);
        });
      }

      document.getElementById("btn-cp-submit").addEventListener("click", () => {
        if (Object.values(picks).includes(null)) {
          playTone("err");
          showFeedback("warn", "Issue a checkpoint decision for all 3 tissue scans.");
          return;
        }
        if (SCANS.every((sc) => picks[sc.id] === sc.ans)) {
          completeMission(
            "bio-mitosis",
            "Mitosis & Cell-Cycle Checkpoints Cleared! Zero radiation-corrupted cells allowed to divide."
          );
        } else {
          playTone("err");
          showFeedback("err", "Checkpoint error: Scan A needs G2 DNA Repair, Scan B is healthy (Approve), and Scan C must Halt Anaphase until every kinetochore attaches.");
        }
      });

      paint();
    }

    if (savedInit.stage === 2) renderStage2();
    else renderStage1();
  }

  /* =========================================================================
   * SEMESTER 1 CAPSTONE — PAINE FIELD FLIGHT READINESS REVIEW (6 STATIONS)
   * ========================================================================= */
  function runCapstoneMission() {
    const STATIONS = [
      {
        tag: "Station 1 · IAR115 / ENGR& 114",
        q: "In third-angle orthographic projection (SOLIDWORKS / ASME standard), where is the TOP view placed relative to the FRONT view?",
        opts: ["Directly above the Front view", "Directly below the Front view", "To the left of the Front view"],
        ans: 0,
      },
      {
        tag: "Station 2 · IAR115 Fabrication",
        q: "Your Aerospace team needs a high-precision 6061-T6 aluminum bulkhead with ±0.05 mm tolerances. Which MTHS shop machine should you select?",
        opts: ["FDM 3D Printer", "CNC Laser Cutter", "3-Axis CNC Mill"],
        ans: 2,
      },
      {
        tag: "Station 3 · Honors Geometry Ch. 3",
        q: "Two parallel runways are crossed by a flight path. If an interior angle measures 112°, what is the measure of its CONSECUTIVE (same-side) interior angle?",
        opts: ["112°", "68°", "78°"],
        ans: 1,
      },
      {
        tag: "Station 4 · Honors Geometry Ch. 4–5",
        q: "A UAV wingtip at (3, −2) is rotated 90° counterclockwise about the origin (0,0). What are its new coordinates?",
        opts: ["(2, 3)", "(−2, −3)", "(−3, 2)"],
        ans: 0,
      },
      {
        tag: "Station 5 · SCI221 Cell Transport",
        q: "An astronaut's red blood cells are accidentally exposed to pure distilled water (0% solute). What happens to the cells?",
        opts: [
          "The bath is hypotonic; water rushes in and cells swell/burst (lysis).",
          "The bath is hypertonic; water exits and cells shrink.",
          "The bath is isotonic; no net water movement occurs.",
        ],
        ans: 0,
      },
      {
        tag: "Station 6 · SCI221 Cellular Energetics & Mitosis",
        q: "During orbital darkness when grow-lights turn off, why does cabin CO₂ rise while O₂ drops?",
        opts: [
          "Algal photosynthesis stops without light, while cellular respiration continues consuming O₂ and releasing CO₂.",
          "Mitochondria stop running without sunlight.",
          "Photosynthesis converts O₂ into CO₂ in the dark.",
        ],
        ans: 0,
      },
    ];

    const savedCap = getCheckpoint(CAPSTONE_MISSION.id) || {};
    let idx =
      Number.isInteger(savedCap.idx) && savedCap.idx >= 0 && savedCap.idx < STATIONS.length
        ? savedCap.idx
        : 0;
    let score =
      Number.isInteger(savedCap.score) && savedCap.score >= 0 && savedCap.score <= idx
        ? savedCap.score
        : 0;

    function renderStation() {
      const st = STATIONS[idx];
      setStepLabel(`Station ${idx + 1} of ${STATIONS.length} · Score: ${score}/${idx}`);
      clearFeedback();

      const cp = getCheckpoint(CAPSTONE_MISSION.id) || {};
      let picked =
        cp.idx === idx && Number.isInteger(cp.picked) && cp.picked >= 0 && cp.picked < st.opts.length
          ? cp.picked
          : null;
      let locked = false;

      elStageHost.innerHTML = `
        <div class="lab-panel">
          <div class="eyebrow" style="margin-bottom:6px;">${st.tag}</div>
          <h3 style="font-size:18px;margin-bottom:14px;">${st.q}</h3>
          <div id="cap-opts" style="display:flex;flex-direction:column;gap:10px;"></div>
          <div class="action-bar">
            <span class="micro-note">Pass threshold: 5 of 6 stations cleared.</span>
            <button type="button" class="btn-primary" id="cap-submit">Lock Station Answer</button>
          </div>
        </div>
      `;

      const host = document.getElementById("cap-opts");
      const btnSubmit = document.getElementById("cap-submit");
      function paint() {
        host.innerHTML = "";
        st.opts.forEach((text, i) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `choice-btn${picked === i ? " selected" : ""}`;
          btn.disabled = locked;
          btn.innerHTML = `<strong>${["A", "B", "C"][i]}. ${text}</strong>`;
          btn.addEventListener("click", () => {
            if (locked) return;
            picked = i;
            playTone("click");
            saveCheckpoint(
              CAPSTONE_MISSION.id,
              { idx, score, picked },
              `Station ${idx + 1} of ${STATIONS.length} · Score ${score}/${idx}`
            );
            paint();
          });
          host.appendChild(btn);
        });
      }

      btnSubmit.addEventListener("click", () => {
        if (locked) return;
        if (picked === null) {
          playTone("err");
          showFeedback("warn", "Select an answer before locking this pre-flight station.");
          return;
        }
        locked = true;
        btnSubmit.disabled = true;
        paint();

        const correct = picked === st.ans;
        if (correct) score++;
        playTone(correct ? "ok" : "err");

        if (idx < STATIONS.length - 1) {
          saveCheckpoint(
            CAPSTONE_MISSION.id,
            { idx: idx + 1, score, picked: null },
            `Station ${idx + 2} of ${STATIONS.length} · Score ${score}/${idx + 1}`
          );
          showFeedback(
            correct ? "ok" : "err",
            correct
              ? `Station ${idx + 1} cleared!`
              : `Station ${idx + 1} missed — correct answer: "${st.opts[st.ans]}".`,
            { label: `Proceed to Station ${idx + 2} →`, onClick: () => { idx++; renderStation(); } }
          );
        } else {
          if (score >= 5) {
            completeMission(
              CAPSTONE_MISSION.id,
              `MTHS Grade 9 Semester 1 Flight Wings Earned! Final Checkride Score: ${score} / ${STATIONS.length}.`
            );
          } else {
            clearCheckpoint(CAPSTONE_MISSION.id);
            showFeedback(
              "warn",
              `Checkride Score: ${score} / ${STATIONS.length} (need 5/6 for Flight Wings). Review any weak lab bay and retry!`,
              { label: "Retry Flight Review", onClick: () => launchMission(CAPSTONE_MISSION.id, { fresh: true }) }
            );
          }
        }
      });

      paint();
    }

    renderStation();
  }

  /* -------------------- Global Wire-Up -------------------- */
  document.getElementById("btn-home").addEventListener("click", showHub);
  document.getElementById("btn-back-hub").addEventListener("click", showHub);

  if (elBtnRestartMission) {
    elBtnRestartMission.addEventListener("click", () => {
      if (!activeMissionId) return;
      launchMission(activeMissionId, { fresh: true });
    });
  }

  document.getElementById("btn-start-next").addEventListener("click", () => {
    const recentCp = getMostRecentCheckpointMission();
    if (recentCp) {
      launchMission(recentCp.mission.id);
      return;
    }
    const next = getAllMissionList().find((m) => !state.completed[m.id]) || getAllMissionList()[0];
    launchMission(next.id);
  });

  document.getElementById("btn-open-capstone").addEventListener("click", () => launchMission(CAPSTONE_MISSION.id));
  document.getElementById("btn-launch-capstone").addEventListener("click", () => launchMission(CAPSTONE_MISSION.id));

  document.getElementById("btn-syllabus").addEventListener("click", () => {
    elModalSyllabus.classList.remove("hidden");
  });
  document.getElementById("btn-close-syllabus").addEventListener("click", () => {
    elModalSyllabus.classList.add("hidden");
  });
  document.getElementById("btn-close-syllabus-2").addEventListener("click", () => {
    elModalSyllabus.classList.add("hidden");
  });
  elModalSyllabus.addEventListener("click", (e) => {
    if (e.target === elModalSyllabus) elModalSyllabus.classList.add("hidden");
  });

  document.getElementById("btn-reset-progress").addEventListener("click", () => {
    const msg = syncMeta.code
      ? "Reset all saved Hangar 9 progress, XP, and mid-mission checkpoints (including your linked Cloud Sync slot)?"
      : "Reset all saved Hangar 9 progress, XP, and mid-mission checkpoints on this device?";
    if (!window.confirm(msg)) return;
    state = sanitizeProgressState({
      audioEnabled: state.audioEnabled,
      updatedAt: Date.now(),
    });
    saveState();
    elModalSyllabus.classList.add("hidden");
    showHub();
    if (syncMeta.code) {
      pushCloudNow();
    }
  });

  elBtnAudio.addEventListener("click", () => {
    state.audioEnabled = !state.audioEnabled;
    state.updatedAt = Date.now();
    saveState();
    updateHud();
    scheduleCloudPush();
    if (state.audioEnabled) playTone("click");
  });

  /* -------------------- Cloud Sync Modal Wire-Up -------------------- */
  function openSyncModal() {
    setSyncModalMessage("", "");
    updateSyncUi();
    elModalSync.classList.remove("hidden");
  }

  function closeSyncModal() {
    elModalSync.classList.add("hidden");
  }

  if (elBtnSync) elBtnSync.addEventListener("click", openSyncModal);
  document.getElementById("btn-close-sync").addEventListener("click", closeSyncModal);
  document.getElementById("btn-close-sync-2").addEventListener("click", closeSyncModal);
  elModalSync.addEventListener("click", (e) => {
    if (e.target === elModalSync) closeSyncModal();
  });

  document.getElementById("btn-sync-enable").addEventListener("click", async () => {
    const newCode = generateSyncCode();
    syncMeta.code = newCode;
    syncMeta.lastSyncedAt = 0;
    saveSyncMeta();
    state.updatedAt = state.updatedAt || Date.now();
    saveState();
    updateSyncUi();
    setSyncModalMessage("warn", "Creating your private Cloud Sync slot…");
    const res = await pushCloudNow();
    if (res.ok) {
      playTone("ok");
      setSyncModalMessage(
        "ok",
        "Cloud Sync active! Save your code or Sync Link to open your missions & checkpoints on any device."
      );
    } else {
      setSyncModalMessage(
        "warn",
        `Sync Code generated (${newCode}), saved locally. Cloud endpoint unreachable right now (${res.error || "offline"}) — will retry when online.`
      );
    }
  });

  async function handleLinkCode(rawInput, { isSwitch = false } = {}) {
    const code = normalizeSyncCode(rawInput);
    if (!code) {
      playTone("err");
      setSyncModalMessage("err", "Enter a valid Sync Code (8–48 letters/numbers/hyphens, e.g. H9-XXXX-XXXX-XXXX).");
      return;
    }
    setSyncModalMessage("warn", `Checking cloud slot ${code}…`);
    const res = await pullAndMergeCloud({
      codeOverride: code,
      requireExisting: true,
      allowRerenderHub: true,
    });
    if (res.ok) {
      playTone("ok");
      if (elInpSyncCode) elInpSyncCode.value = "";
      if (elInpSyncSwitch) elInpSyncSwitch.value = "";
      setSyncModalMessage(
        "ok",
        isSwitch
          ? `Switched to ${code} and merged progress cleanly!`
          : `Linked to ${code}! Your missions, XP, and mid-mission checkpoints are synced.`
      );
      if (activeMissionId && state.completed[activeMissionId]) {
        showHub();
      } else if (activeMissionId) {
        launchMission(activeMissionId);
      }
    } else if (res.notFound) {
      playTone("err");
      setSyncModalMessage(
        "warn",
        `No cloud save found for "${code}". Double-check the code, or generate a new Sync Code above.`
      );
    } else {
      playTone("err");
      setSyncModalMessage(
        "err",
        `Could not reach Cloud Sync (${res.error || "offline"}). Your local progress is safe — try again when online.`
      );
    }
  }

  document.getElementById("btn-sync-link").addEventListener("click", () => {
    handleLinkCode(elInpSyncCode ? elInpSyncCode.value : "", { isSwitch: false });
  });
  elInpSyncCode.addEventListener("keydown", (e) => {
    if (e.key === "Enter") handleLinkCode(elInpSyncCode.value, { isSwitch: false });
  });

  document.getElementById("btn-sync-switch").addEventListener("click", () => {
    handleLinkCode(elInpSyncSwitch ? elInpSyncSwitch.value : "", { isSwitch: true });
  });
  elInpSyncSwitch.addEventListener("keydown", (e) => {
    if (e.key === "Enter") handleLinkCode(elInpSyncSwitch.value, { isSwitch: true });
  });

  document.getElementById("btn-sync-now").addEventListener("click", async () => {
    if (!syncMeta.code) return;
    setSyncModalMessage("warn", "Syncing with cloud…");
    const res = await pullAndMergeCloud({ requireExisting: false, allowRerenderHub: true });
    if (res.ok) {
      playTone("ok");
      setSyncModalMessage("ok", "Up to date! Missions, XP, and checkpoints are synced.");
      if (activeMissionId && !state.completed[activeMissionId] && res.localChanged) {
        launchMission(activeMissionId);
      }
    } else {
      playTone("err");
      setSyncModalMessage("err", `Sync failed (${res.error || "offline"}). Local progress is safe.`);
    }
  });

  document.getElementById("btn-sync-copy-code").addEventListener("click", async () => {
    if (!syncMeta.code) return;
    const ok = await copyToClipboard(syncMeta.code);
    setSyncModalMessage(ok ? "ok" : "warn", ok ? "Sync Code copied to clipboard." : `Select and copy: ${syncMeta.code}`);
  });

  document.getElementById("btn-sync-copy-link").addEventListener("click", async () => {
    if (!syncMeta.code) return;
    const link = getMagicSyncLink(syncMeta.code);
    const ok = await copyToClipboard(link);
    setSyncModalMessage(
      ok ? "ok" : "warn",
      ok ? "Magic Sync Link copied! Open it on any device to auto-link your progress." : link
    );
  });

  document.getElementById("btn-sync-disconnect").addEventListener("click", () => {
    if (!syncMeta.code) return;
    if (syncDebounceTimer) {
      clearTimeout(syncDebounceTimer);
      syncDebounceTimer = null;
    }
    syncMeta = { code: "", lastSyncedAt: 0 };
    syncDirty = false;
    syncStatus = "local";
    saveSyncMeta();
    updateSyncUi();
    setSyncModalMessage("warn", "Disconnected from Cloud Sync. Your local progress stays saved in this browser.");
  });

  document.getElementById("btn-backup-export").addEventListener("click", async () => {
    const code = encodeBackupCode(state);
    if (elSyncBackupText) {
      elSyncBackupText.value = code;
      elSyncBackupText.select();
    }
    const ok = await copyToClipboard(code);
    setSyncModalMessage(
      "ok",
      ok ? "Offline Backup Code generated and copied to clipboard." : "Offline Backup Code generated — copy it from the box below."
    );
  });

  document.getElementById("btn-backup-import").addEventListener("click", () => {
    try {
      const imported = decodeBackupCode(elSyncBackupText ? elSyncBackupText.value : "");
      state = mergeProgressStates(state, imported);
      state.updatedAt = Date.now();
      saveState();
      if (activeMissionId && !state.completed[activeMissionId]) {
        launchMission(activeMissionId);
      } else {
        renderHub();
      }
      if (syncMeta.code) pushCloudNow();
      playTone("ok");
      setSyncModalMessage("ok", "Offline Backup restored and merged! All completed missions and checkpoints loaded.");
    } catch (err) {
      playTone("err");
      setSyncModalMessage("err", err && err.message ? err.message : "Invalid backup code.");
    }
  });

  /* -------------------- Lifecycle Flush & Startup Bootstrap -------------------- */
  function flushPendingSync() {
    if (syncMeta.code && syncDirty) {
      pushCloudNow({ keepalive: true });
    }
  }

  window.addEventListener("pagehide", flushPendingSync);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushPendingSync();
  });
  window.addEventListener("online", () => {
    if (syncMeta.code) {
      if (syncDirty) pushCloudNow();
      else pullAndMergeCloud({ requireExisting: false, allowRerenderHub: true });
    }
  });

  function bootstrap() {
    // 1. Check for ?sync=CODE magic link and immediately strip it from the URL/history
    let magicCode = "";
    try {
      const url = new URL(window.location.href);
      const rawParam = url.searchParams.get("sync");
      if (rawParam !== null) {
        magicCode = normalizeSyncCode(rawParam);
        url.searchParams.delete("sync");
        const cleanSearch = url.searchParams.toString();
        const cleanUrl = `${url.pathname}${cleanSearch ? `?${cleanSearch}` : ""}${url.hash}`;
        window.history.replaceState({}, "", cleanUrl);
      }
    } catch (_) {
      // Ignore URL parsing issues in constrained environments
    }

    // 2. Render Hub or auto-resume active mid-mission checkpoint on same-device reload
    renderHub();
    if (
      !magicCode &&
      state.activeMissionId &&
      state.checkpoints &&
      state.checkpoints[state.activeMissionId] &&
      !state.completed[state.activeMissionId]
    ) {
      launchMission(state.activeMissionId);
    }

    // 3. Kick off background cloud sync if linked via magic link or saved Sync Code
    if (magicCode) {
      pullAndMergeCloud({
        codeOverride: magicCode,
        requireExisting: false,
        allowRerenderHub: true,
      }).then((res) => {
        if (res.ok) {
          updateHud();
        }
      });
    } else if (syncMeta.code) {
      pullAndMergeCloud({
        requireExisting: false,
        allowRerenderHub: true,
      });
    }
  }

  bootstrap();
})();
