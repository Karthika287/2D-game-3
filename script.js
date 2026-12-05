"use strict";

/* ==========================================================================
   G0468: Access Control — Part 4: Level 1 + Level 2 (Dual Access & Hazards)
   ========================================================================== */

(function () {
  const LOGICAL_WIDTH = 1120;
  const LOGICAL_HEIGHT = 600;

  const LEVEL1_DURATION_SECONDS = 60;
  const LEVEL2_DURATION_SECONDS = 75;
  const LEVEL2_MAX_GAP_SECONDS = 12;

  const POINTS_CORRECT = 100;
  const POINTS_INCORRECT = 50;

  const startScreen = document.getElementById("start-screen");
  const gameScreen = document.getElementById("game-screen");

  const startGameBtn = document.getElementById("start-game-btn");
  const backToMenuBtn = document.getElementById("back-to-menu-btn");
  const restartLevelBtn = document.getElementById("restart-level-btn");

  const winOverlay = document.getElementById("win-overlay");
  const winScore = document.getElementById("win-score");
  const winTime = document.getElementById("win-time");
  const winSecured = document.getElementById("win-secured");
  const winRestartBtn = document.getElementById("win-restart-btn");
  const winContinueBtn = document.getElementById("win-continue-btn");

  const loseOverlay = document.getElementById("lose-overlay");
  const loseBadge = document.getElementById("lose-badge");
  const loseTitle = document.getElementById("lose-title");
  const loseDesc = document.getElementById("lose-desc");
  const loseScore = document.getElementById("lose-score");
  const loseSecured = document.getElementById("lose-secured");
  const loseRemaining = document.getElementById("lose-remaining");
  const loseRestartBtn = document.getElementById("lose-restart-btn");
  const loseMenuBtn = document.getElementById("lose-menu-btn");

  const finalWinOverlay = document.getElementById("final-win-overlay");
  const finalWinScore = document.getElementById("final-win-score");
  const finalWinTime = document.getElementById("final-win-time");
  const finalWinStatus = document.getElementById("final-win-status");
  const finalRestartBtn = document.getElementById("final-restart-btn");
  const finalMenuBtn = document.getElementById("final-menu-btn");

  const hudLevel = document.getElementById("hud-level");
  const hudObjective = document.getElementById("hud-objective");
  const hudSecured = document.getElementById("hud-secured");
  const hudRemaining = document.getElementById("hud-remaining");
  const hudScore = document.getElementById("hud-score");
  const hudTimer = document.getElementById("hud-timer");
  const hudStatus = document.getElementById("hud-status");
  const hudStatusText = document.getElementById("hud-status-text");

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const PERMISSIONS = [
    {
      code: "READ",
      label: "Read",
      desc: "View logs & data only",
      color: "#38bdf8",
    },
    {
      code: "WRITE",
      label: "Write",
      desc: "Modify records & storage",
      color: "#a78bfa",
    },
    {
      code: "ADMIN",
      label: "Admin",
      desc: "Full system & key control",
      color: "#f59e0b",
    },
    {
      code: "DENY",
      label: "Deny",
      desc: "Block all network access",
      color: "#ef4444",
    },
  ];

  const PERMISSION_MAP = Object.fromEntries(PERMISSIONS.map((p) => [p.code, p]));

  const CONSOLE_BOX = {
    x: 28,
    y: 62,
    width: 256,
    height: 374,
    title: "SECURITY CONSOLE",
  };

  const LEVEL1_OBSTACLES = [
    {
      x: 310,
      y: 84,
      width: 82,
      height: 76,
      label: "FIREWALL A",
      sublabel: "STATIC",
    },
    {
      x: 310,
      y: 262,
      width: 82,
      height: 76,
      label: "DMZ GATE",
      sublabel: "STATIC",
    },
    {
      x: 724,
      y: 170,
      width: 52,
      height: 146,
      label: "VAULT WALL",
      sublabel: "STATIC",
      vertical: true,
    },
  ];

  const LEVEL2_ISOLATION_WALL = {
    x: 310,
    y: 198,
    width: 424,
    height: 22,
    label: "DUAL-CHANNEL ISOLATION BARRIER // STATIC",
  };

  const LEVEL2_HAZARD_PANEL = {
    x: 754,
    y: 62,
    width: 338,
    height: 294,
  };

  const FEEDBACK_BAR = {
    x: 306,
    y: 374,
    width: 786,
    height: 62,
  };

  const NEXT_BTN_BOX = {
    x: 946,
    y: 386,
    width: 134,
    height: 38,
  };

  const DOCK_BOX = {
    x: 28,
    y: 452,
    width: 1064,
    height: 128,
  };

  const LEVEL1_TARGETS = [
    {
      order: 1,
      tag: "#1",
      id: "USR-104",
      name: "Maya Lin",
      kind: "USER",
      role: "SOC Analyst",
      requiredPermission: "READ",
      x: 414,
      y: 66,
      width: 200,
      height: 132,
    },
    {
      order: 2,
      tag: "#2",
      id: "DEV-208",
      name: "Audit Server",
      kind: "DEVICE",
      role: "Log Storage",
      requiredPermission: "WRITE",
      x: 414,
      y: 224,
      width: 200,
      height: 132,
    },
    {
      order: 3,
      tag: "#3",
      id: "USR-312",
      name: "Guest Kiosk",
      kind: "USER",
      role: "Lobby Terminal",
      requiredPermission: "DENY",
      x: 794,
      y: 66,
      width: 200,
      height: 132,
    },
    {
      order: 4,
      tag: "#4",
      id: "DEV-405",
      name: "Vault Core",
      kind: "DEVICE",
      role: "Key Management",
      requiredPermission: "ADMIN",
      x: 794,
      y: 224,
      width: 200,
      height: 132,
    },
  ];

  const LEVEL2_TARGETS = [
    {
      order: 1,
      tag: "#A",
      id: "APP-501",
      name: "Ops Console",
      kind: "USER",
      role: "Remote Engineer",
      requiredPermission: "WRITE",
      x: 322,
      y: 62,
      width: 298,
      height: 126,
    },
    {
      order: 2,
      tag: "#B",
      id: "DB-602",
      name: "Core Ledger",
      kind: "DEVICE",
      role: "Primary Database",
      requiredPermission: "ADMIN",
      x: 322,
      y: 230,
      width: 298,
      height: 126,
    },
  ];

  // Level 2 dynamic hazard timeline (elapsed seconds)
  const LEVEL2_HAZARD_EVENTS = [
    {
      id: "audit-lock",
      targetId: "APP-501",
      warnAt: 4,
      triggerAt: 8,
      newRequiredPermission: "READ",
      warningTitle: "INCOMING RESTRICTION",
      warningMessage:
        "Audit Lock approaching Ops Console (APP-501). Required access will restrict from WRITE to READ.",
      activeTitle: "AUDIT LOCK ACTIVE",
      activeMessage:
        "Ops Console (APP-501) restricted to READ-ONLY! Switch Target #A to READ immediately to prevent a security gap.",
    },
    {
      id: "intrusion-probe",
      targetId: "DB-602",
      warnAt: 18,
      triggerAt: 22,
      newRequiredPermission: "DENY",
      warningTitle: "INTRUSION PROBE DETECTED",
      warningMessage:
        "Threat scanner closing on Core Ledger (DB-602). Prepare to lock down DB-602 with DENY.",
      activeTitle: "EMERGENCY LOCKDOWN",
      activeMessage:
        "Intrusion probe hit Core Ledger (DB-602)! Required permission changed to DENY — quarantine Target #B now.",
    },
  ];

  const state = {
    level: 1,
    phase: "idle", // "idle" | "playing" | "won" | "lost"
    score: 0,
    timeRemaining: LEVEL1_DURATION_SECONDS,
    elapsedSeconds: 0,
    gapSeconds: 0,
    timerId: null,
    rafId: null,
    scannerPhase: 0, // 0..1 visual sweep position for Level 2 moving threat indicator
    targets: [],
    selectedTargetId: null,
    hoveredTargetId: null,
    hoveredPermissionCode: null,
    hoveredNextBtn: false,
    pressedTargetId: null,
    pressedPermissionCode: null,
    pressedNextBtn: false,
    hazardState: {
      mode: "patrol", // "patrol" | "warning" | "active"
      targetId: null,
      countdown: 0,
      title: "SCANNER PATROLLING",
      message: "Monitoring simultaneous channels for anomalous traffic.",
      activatedIds: [],
    },
    feedback: {
      tone: "info", // "info" | "success" | "warning"
      title: "STEP 1: SELECT A TARGET",
      message:
        "Click target #1-#4 (or Next Target) to select a node, then assign the correct permission below.",
    },
  };

  /* ------------------------------------------------------------------------
     Formatting, Timer & Animation Loop
     ------------------------------------------------------------------------ */

  function formatTime(totalSeconds) {
    const clamped = Math.max(0, totalSeconds);
    const mins = Math.floor(clamped / 60);
    const secs = clamped % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function formatScore(score) {
    return String(Math.max(0, score)).padStart(4, "0");
  }

  function stopTimer() {
    if (state.timerId !== null) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function stopAnimationLoop() {
    if (state.rafId !== null && typeof window.cancelAnimationFrame === "function") {
      window.cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
  }

  function startAnimationLoop() {
    stopAnimationLoop();
    if (typeof window.requestAnimationFrame !== "function") return;

    let lastTs = null;
    function frame(ts) {
      if (state.phase !== "playing" || state.level !== 2) {
        state.rafId = null;
        return;
      }

      if (lastTs === null) lastTs = ts;
      const dt = Math.min((ts - lastTs) / 1000, 0.1);
      lastTs = ts;

      if (state.hazardState.mode === "patrol") {
        state.scannerPhase = (state.scannerPhase + dt * 0.55) % 2;
      } else {
        const targetIndex = state.hazardState.targetId === "DB-602" ? 1 : 0;
        state.scannerPhase += (targetIndex - state.scannerPhase) * Math.min(1, dt * 8);
      }

      renderScene();
      state.rafId = window.requestAnimationFrame(frame);
    }

    state.rafId = window.requestAnimationFrame(frame);
  }

  function startTimer() {
    stopTimer();
    state.timerId = setInterval(tickTimer, 1000);
  }

  function tickTimer() {
    if (state.phase !== "playing") {
      stopTimer();
      return;
    }

    state.timeRemaining = Math.max(0, state.timeRemaining - 1);
    state.elapsedSeconds += 1;

    if (state.level === 2) {
      processLevel2Hazards();
      if (state.phase !== "playing") return;

      const hasUnsafeGap = state.targets.some((t) => t.status === "unsafe");
      if (hasUnsafeGap) {
        state.gapSeconds += 1;
        if (state.gapSeconds >= LEVEL2_MAX_GAP_SECONDS) {
          updateHud();
          triggerLoseState("gap");
          return;
        }
      } else {
        state.gapSeconds = 0;
      }
    }

    updateHud();

    if (state.timeRemaining <= 0) {
      triggerLoseState("timeout");
      return;
    }

    renderScene();
  }

  /* ------------------------------------------------------------------------
     Level Setup & Dynamic Hazard Engine
     ------------------------------------------------------------------------ */

  function cloneTargets(templateList) {
    return templateList.map((t) => ({
      ...t,
      assignedPermission: null,
      status: "unassigned", // "unassigned" | "secured" | "unsafe"
      hasScoredCorrect: false,
      hazardTag: null,
    }));
  }

  function hideResultOverlays() {
    winOverlay.classList.add("hidden");
    loseOverlay.classList.add("hidden");
    finalWinOverlay.classList.add("hidden");
  }

  function startLevel1() {
    stopTimer();
    stopAnimationLoop();
    hideResultOverlays();

    state.level = 1;
    state.phase = "playing";
    state.score = 0;
    state.timeRemaining = LEVEL1_DURATION_SECONDS;
    state.elapsedSeconds = 0;
    state.gapSeconds = 0;
    state.targets = cloneTargets(LEVEL1_TARGETS);
    state.selectedTargetId = null;
    state.hoveredTargetId = null;
    state.hoveredPermissionCode = null;
    state.hoveredNextBtn = false;
    state.pressedTargetId = null;
    state.pressedPermissionCode = null;
    state.pressedNextBtn = false;
    state.feedback = {
      tone: "info",
      title: "STEP 1: SELECT A TARGET",
      message:
        "Click any target node (#1-#4) or Next Target to select it, then assign its required permission.",
    };

    hudLevel.textContent = "01 — Static Check";
    if (hudObjective) {
      hudObjective.textContent =
        "Assign exact permissions to all 4 targets without creating security gaps before time runs out.";
    }
    updateHud();
    renderScene();
    startTimer();
  }

  function startLevel2() {
    stopTimer();
    stopAnimationLoop();
    hideResultOverlays();

    state.level = 2;
    state.phase = "playing";
    state.score = 0;
    state.timeRemaining = LEVEL2_DURATION_SECONDS;
    state.elapsedSeconds = 0;
    state.gapSeconds = 0;
    state.scannerPhase = 0;
    state.targets = cloneTargets(LEVEL2_TARGETS);
    state.selectedTargetId = "APP-501";
    state.hoveredTargetId = null;
    state.hoveredPermissionCode = null;
    state.hoveredNextBtn = false;
    state.pressedTargetId = null;
    state.pressedPermissionCode = null;
    state.pressedNextBtn = false;
    state.hazardState = {
      mode: "patrol",
      targetId: null,
      countdown: 0,
      title: "SCANNER PATROLLING",
      message:
        "Manage both targets simultaneously. Watch for incoming hazard warnings before permissions shift.",
      activatedIds: [],
    };
    state.feedback = {
      tone: "info",
      title: "LEVEL 2: DUAL ACCESS CONTROL",
      message:
        "Target #A (Ops Console) selected. Secure BOTH targets and respond quickly when dynamic hazards shift requirements.",
    };

    hudLevel.textContent = "02 — Dual Access";
    if (hudObjective) {
      hudObjective.textContent =
        "Secure both simultaneous targets and update permissions when dynamic hazards strike before a breach or timeout.";
    }
    updateHud();
    renderScene();
    startTimer();
    startAnimationLoop();
  }

  function restartCurrentLevel() {
    if (state.level === 2) {
      startLevel2();
    } else {
      startLevel1();
    }
  }

  function processLevel2Hazards() {
    const tSec = state.elapsedSeconds;

    for (const evt of LEVEL2_HAZARD_EVENTS) {
      // Advance warning window
      if (tSec >= evt.warnAt && tSec < evt.triggerAt) {
        const secsLeft = evt.triggerAt - tSec;
        state.hazardState = {
          ...state.hazardState,
          mode: "warning",
          targetId: evt.targetId,
          countdown: secsLeft,
          title: `${evt.warningTitle} (${secsLeft}s)`,
          message: evt.warningMessage,
        };

        const target = state.targets.find((t) => t.id === evt.targetId);
        if (target) {
          target.hazardTag = `WARN ${secsLeft}s`;
        }

        if (tSec === evt.warnAt) {
          state.feedback = {
            tone: "warning",
            title: `HAZARD WARNING (${secsLeft}s): ${evt.targetId}`,
            message: evt.warningMessage,
          };
        }
        return;
      }

      // Activate hazard at triggerAt (exactly once)
      if (tSec >= evt.triggerAt && !state.hazardState.activatedIds.includes(evt.id)) {
        state.hazardState.activatedIds.push(evt.id);
        state.hazardState = {
          ...state.hazardState,
          mode: "active",
          targetId: evt.targetId,
          countdown: 0,
          title: evt.activeTitle,
          message: evt.activeMessage,
        };

        const target = state.targets.find((t) => t.id === evt.targetId);
        if (target) {
          target.requiredPermission = evt.newRequiredPermission;
          target.hazardTag = "RESTRICTED";
          target.hasScoredCorrect = false;

          if (target.assignedPermission) {
            if (target.assignedPermission === target.requiredPermission) {
              target.status = "secured";
            } else {
              target.status = "unsafe";
            }
          }

          // Focus the affected target so the player sees what changed immediately
          state.selectedTargetId = target.id;
        }

        state.feedback = {
          tone: "warning",
          title: `${evt.activeTitle}: ${evt.targetId}`,
          message: evt.activeMessage,
        };

        checkLevel2Victory();
        return;
      }
    }
  }

  function checkLevel2Victory() {
    if (state.level !== 2 || state.phase !== "playing") return false;

    const allSecured =
      state.targets.length > 0 && state.targets.every((t) => t.status === "secured");
    const hasHazardResolved = state.hazardState.activatedIds.length >= 1;

    if (allSecured && hasHazardResolved) {
      triggerWinState();
      return true;
    }

    return false;
  }

  /* ------------------------------------------------------------------------
     Win & Lose State Handlers
     ------------------------------------------------------------------------ */

  function triggerWinState() {
    stopTimer();
    stopAnimationLoop();
    state.phase = "won";
    state.hoveredTargetId = null;
    state.hoveredPermissionCode = null;
    state.hoveredNextBtn = false;
    canvas.style.cursor = "default";

    const total = state.targets.length;
    const securedCount = state.targets.filter((t) => t.status === "secured").length;

    updateHud();
    renderScene();

    if (state.level === 1) {
      winScore.textContent = formatScore(state.score);
      winTime.textContent = formatTime(state.timeRemaining);
      winSecured.textContent = `${securedCount} / ${total}`;
      winOverlay.classList.remove("hidden");
    } else {
      finalWinScore.textContent = formatScore(state.score);
      finalWinTime.textContent = formatTime(state.timeRemaining);
      finalWinStatus.textContent = "SAFE";
      finalWinOverlay.classList.remove("hidden");
    }
  }

  function triggerLoseState(reason) {
    stopTimer();
    stopAnimationLoop();
    state.phase = "lost";
    state.hoveredTargetId = null;
    state.hoveredPermissionCode = null;
    state.hoveredNextBtn = false;
    canvas.style.cursor = "default";

    const total = state.targets.length;
    const securedCount = state.targets.filter((t) => t.status === "secured").length;
    const remainingCount = total - securedCount;

    if (reason === "gap") {
      loseBadge.textContent = "SECURITY BREACH // GAP UNRESOLVED";
      loseTitle.textContent = "Critical Security Breach";
      loseDesc.textContent =
        "A security gap remained active for too long without remediation, allowing unauthorized access across the dual channel.";
    } else {
      loseBadge.textContent = "TIME EXPIRED // SECURITY INCOMPLETE";
      loseTitle.textContent = "Lockdown Triggered";
      loseDesc.textContent = `The security task was not completed in time. Unsecured targets remained exposed when the Level ${state.level} countdown reached zero.`;
    }

    loseScore.textContent = formatScore(state.score);
    loseSecured.textContent = `${securedCount} / ${total}`;
    loseRemaining.textContent = String(remainingCount);

    updateHud();
    renderScene();
    loseOverlay.classList.remove("hidden");
  }

  /* ------------------------------------------------------------------------
     Target Selection & Permission Validation
     ------------------------------------------------------------------------ */

  function getSelectedTarget() {
    if (!state.selectedTargetId) return null;
    return state.targets.find((t) => t.id === state.selectedTargetId) || null;
  }

  function getAssignedBadgeRect(target) {
    if (state.level === 2) {
      return {
        x: target.x + target.width + 10,
        y: target.y + 10,
        width: 104,
        height: 106,
      };
    }

    return {
      x: target.x + target.width + 8,
      y: target.y + 18,
      width: target.x > 700 ? 90 : 92,
      height: 96,
    };
  }

  function getPermissionCardRects() {
    const gap = 16;
    const innerPad = 18;
    const count = PERMISSIONS.length;
    const cardW = (DOCK_BOX.width - innerPad * 2 - gap * (count - 1)) / count;
    const cardH = 72;
    const cardY = DOCK_BOX.y + 40;

    return PERMISSIONS.map((perm, index) => ({
      perm,
      x: DOCK_BOX.x + innerPad + index * (cardW + gap),
      y: cardY,
      width: cardW,
      height: cardH,
    }));
  }

  function explainSecurityGap(target, assignedCode) {
    const assignedLabel = PERMISSION_MAP[assignedCode].label;
    const requiredLabel = PERMISSION_MAP[target.requiredPermission].label;

    if (target.id === "USR-104") {
      if (assignedCode === "DENY") {
        return `Denying ${target.name} blocks an authorized SOC Analyst from viewing logs. Required: ${requiredLabel}.`;
      }
      return `Granting ${assignedLabel} to ${target.name} (${target.role}) creates an over-privilege gap and risks log tampering. Required: ${requiredLabel}.`;
    }

    if (target.id === "DEV-208") {
      if (assignedCode === "READ") {
        return `${assignedLabel} is insufficient: ${target.name} cannot write incoming audit events. Required: ${requiredLabel}.`;
      }
      if (assignedCode === "ADMIN") {
        return `Granting ${assignedLabel} to ${target.name} exposes root control if log storage is compromised. Required: ${requiredLabel}.`;
      }
      return `Denying ${target.name} creates an audit logging blind spot across the network. Required: ${requiredLabel}.`;
    }

    if (target.id === "USR-312") {
      return `Security gap! Granting ${assignedLabel} to an untrusted ${target.name} (${target.role}) exposes internal nodes. Required: ${requiredLabel}.`;
    }

    if (target.id === "DEV-405") {
      if (assignedCode === "DENY") {
        return `Denying ${target.name} locks out critical key management services. Required: ${requiredLabel}.`;
      }
      return `${assignedLabel} is insufficient for ${target.name} (${target.role}) to rotate keys and enforce policies. Required: ${requiredLabel}.`;
    }

    if (target.id === "APP-501") {
      if (target.requiredPermission === "READ") {
        return `Audit Lock active! ${assignedLabel} exceeds temporary restriction on ${target.name}. Switch to ${requiredLabel}.`;
      }
      if (assignedCode === "ADMIN") {
        return `Over-privileged! ${target.name} does not need Admin control. Required: ${requiredLabel}.`;
      }
      return `${assignedLabel} does not meet ${target.name}'s current operational policy. Required: ${requiredLabel}.`;
    }

    if (target.id === "DB-602") {
      if (target.requiredPermission === "DENY") {
        return `Intrusion probe active! Leaving ${assignedLabel} open on ${target.name} risks data exfiltration. Switch to ${requiredLabel}.`;
      }
      return `${assignedLabel} is insufficient for ${target.name} (${target.role}) under normal operations. Required: ${requiredLabel}.`;
    }

    return `Assigned ${assignedLabel}, but ${target.name} requires ${requiredLabel}.`;
  }

  function selectTarget(targetId) {
    if (state.phase !== "playing") return;
    const target = state.targets.find((t) => t.id === targetId);
    if (!target) return;

    state.selectedTargetId = target.id;
    const reqLabel = PERMISSION_MAP[target.requiredPermission].label;

    if (target.status === "secured") {
      const assignedLabel = PERMISSION_MAP[target.assignedPermission].label;
      state.feedback = {
        tone: "success",
        title: `SECURED: ${target.id} (${target.name})`,
        message: `Assigned ${assignedLabel} (matches required ${reqLabel}). Choose another permission to change it, or switch targets.`,
      };
    } else if (target.status === "unsafe") {
      state.feedback = {
        tone: "warning",
        title: `SECURITY GAP: ${target.id} (${target.name})`,
        message: explainSecurityGap(target, target.assignedPermission),
      };
    } else {
      state.feedback = {
        tone: "info",
        title: `SELECTED ${target.tag}: ${target.id} (${target.name})`,
        message: `${target.role} requires ${reqLabel} access. Click a permission option below to assign it.`,
      };
    }

    renderScene();
  }

  function assignPermissionToSelected(permCode) {
    if (state.phase !== "playing") return;

    const target = getSelectedTarget();
    if (!target) {
      state.feedback = {
        tone: "warning",
        title: "NO TARGET SELECTED",
        message: "Step 1: Select a user or device target first before assigning a permission.",
      };
      renderScene();
      return;
    }

    if (target.assignedPermission === permCode) {
      return;
    }

    target.assignedPermission = permCode;
    const assignedLabel = PERMISSION_MAP[permCode].label;
    const reqLabel = PERMISSION_MAP[target.requiredPermission].label;

    if (permCode === target.requiredPermission) {
      target.status = "secured";
      if (state.level === 2 && target.hazardTag === "RESTRICTED") {
        target.hazardTag = "RESOLVED";
      }

      let pointsMsg = "";
      if (!target.hasScoredCorrect) {
        state.score += POINTS_CORRECT;
        target.hasScoredCorrect = true;
        pointsMsg = ` (+${POINTS_CORRECT} pts)`;
      }

      if (state.level === 2) {
        const stillUnsafe = state.targets.some((t) => t.status === "unsafe");
        if (!stillUnsafe) {
          state.gapSeconds = 0;
          if (state.hazardState.mode === "active" && state.hazardState.targetId === target.id) {
            state.hazardState.mode = "patrol";
            state.hazardState.targetId = null;
            state.hazardState.title = "THREAT MITIGATED";
            state.hazardState.message =
              "Permission updated safely. Both channels monitored.";
          }
        }

        if (checkLevel2Victory()) {
          return;
        }

        const allSecuredNow = state.targets.every((t) => t.status === "secured");
        if (allSecuredNow && state.hazardState.activatedIds.length === 0) {
          state.feedback = {
            tone: "success",
            title: `BOTH TARGETS SECURED${pointsMsg}`,
            message:
              "Hold steady — incoming Threat Scan will test perimeter response shortly. Stay ready to update permissions.",
          };
        } else {
          state.feedback = {
            tone: "success",
            title: `SECURED: ${target.id} (${target.name})${pointsMsg}`,
            message: `${assignedLabel} assigned correctly (matches ${reqLabel}). Select the other target if still unsecured.`,
          };
        }
      } else {
        const securedCount = state.targets.filter((t) => t.status === "secured").length;
        if (securedCount === state.targets.length) {
          state.feedback = {
            tone: "success",
            title: `ALL ${state.targets.length} TARGETS SECURED`,
            message: `${target.name} granted ${assignedLabel}${pointsMsg}. Level 1 perimeter verified!`,
          };
          triggerWinState();
          return;
        }

        state.feedback = {
          tone: "success",
          title: `SECURED: ${target.id} (${target.name})${pointsMsg}`,
          message: `${assignedLabel} assigned correctly (matches ${reqLabel}). Change if needed, or click Next Target.`,
        };
      }
    } else {
      target.status = "unsafe";
      state.score = Math.max(0, state.score - POINTS_INCORRECT);
      state.feedback = {
        tone: "warning",
        title: `SECURITY GAP: ${target.id} (${target.name}) (-${POINTS_INCORRECT} pts)`,
        message: explainSecurityGap(target, permCode),
      };
    }

    updateHud();
    renderScene();
  }

  function advanceToNextTarget() {
    if (state.phase !== "playing" || state.targets.length === 0) return;

    if (!state.selectedTargetId) {
      selectTarget(state.targets[0].id);
      return;
    }

    const currentIdx = state.targets.findIndex((t) => t.id === state.selectedTargetId);
    const nextIdx = (currentIdx + 1) % state.targets.length;
    selectTarget(state.targets[nextIdx].id);
  }

  function updateHud() {
    const total = state.targets.length;
    const securedCount = state.targets.filter((t) => t.status === "secured").length;
    const remainingCount = total - securedCount;
    const unsafeCount = state.targets.filter((t) => t.status === "unsafe").length;

    hudSecured.textContent = `${securedCount} / ${total}`;
    hudRemaining.textContent = String(remainingCount);
    hudScore.textContent = formatScore(state.score);
    hudTimer.textContent = formatTime(state.timeRemaining);

    hudTimer.classList.remove("timer-warning", "timer-critical");
    if (state.timeRemaining <= 10) {
      hudTimer.classList.add("timer-critical");
    } else if (state.timeRemaining <= 20) {
      hudTimer.classList.add("timer-warning");
    }

    hudStatus.classList.remove(
      "status-standby",
      "status-caution",
      "status-warning",
      "status-secure"
    );

    if (state.phase === "lost") {
      hudStatus.classList.add("status-warning");
      hudStatusText.textContent = "BREACH";
    } else if (unsafeCount > 0) {
      hudStatus.classList.add("status-warning");
      if (state.level === 2) {
        const secsLeft = Math.max(0, LEVEL2_MAX_GAP_SECONDS - state.gapSeconds);
        hudStatusText.textContent = `GAP (${secsLeft}s)`;
      } else {
        hudStatusText.textContent = "GAP DETECTED";
      }
    } else if (state.level === 2 && state.hazardState.mode === "warning") {
      hudStatus.classList.add("status-caution");
      hudStatusText.textContent = "HAZARD WARN";
    } else if (securedCount === total && total > 0) {
      hudStatus.classList.add("status-secure");
      hudStatusText.textContent = state.level === 2 ? "SAFE" : "ALL SECURED";
    } else if (securedCount > 0) {
      hudStatus.classList.add("status-secure");
      hudStatusText.textContent = state.level === 2 ? "SAFE" : "SECURING";
    } else {
      hudStatus.classList.add("status-standby");
      hudStatusText.textContent = state.level === 2 ? "SAFE" : "ACTIVE";
    }
  }

  /* ------------------------------------------------------------------------
     Canvas Drawing Helpers
     ------------------------------------------------------------------------ */

  function configureCanvasResolution() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = LOGICAL_WIDTH * dpr;
    canvas.height = LOGICAL_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawRoundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawWrappedText(text, x, y, maxWidth, lineHeight, maxLines) {
    const words = text.split(" ");
    let line = "";
    let lineCount = 0;

    for (let i = 0; i < words.length; i++) {
      const testLine = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(testLine).width > maxWidth && line) {
        lineCount++;
        if (lineCount >= maxLines) {
          let trimmed = line;
          while (trimmed.length > 3 && ctx.measureText(`${trimmed}...`).width > maxWidth) {
            trimmed = trimmed.slice(0, -1);
          }
          ctx.fillText(`${trimmed}...`, x, y);
          return;
        }
        ctx.fillText(line, x, y);
        line = words[i];
        y += lineHeight;
      } else {
        line = testLine;
      }
    }

    if (line) {
      ctx.fillText(line, x, y);
    }
  }

  function drawBackgroundGrid() {
    ctx.fillStyle = "#070e1b";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const glow = ctx.createRadialGradient(600, 230, 40, 600, 230, 520);
    glow.addColorStop(
      0,
      state.level === 2 ? "rgba(245, 158, 11, 0.08)" : "rgba(14, 165, 233, 0.12)"
    );
    glow.addColorStop(1, "rgba(7, 14, 27, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    ctx.strokeStyle = "rgba(56, 189, 248, 0.065)";
    ctx.lineWidth = 1;
    const step = 32;

    for (let x = step; x < LOGICAL_WIDTH; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, LOGICAL_HEIGHT);
      ctx.stroke();
    }
    for (let y = step; y < LOGICAL_HEIGHT; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_WIDTH, y);
      ctx.stroke();
    }

    // Header Bar inside Canvas
    ctx.fillStyle = "rgba(16, 28, 49, 0.88)";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, 42);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
    ctx.beginPath();
    ctx.moveTo(0, 42);
    ctx.lineTo(LOGICAL_WIDTH, 42);
    ctx.stroke();

    ctx.fillStyle = state.level === 2 ? "#f59e0b" : "#38bdf8";
    ctx.font = '700 12px "Cascadia Code", Consolas, monospace';
    ctx.fillText(
      state.level === 2
        ? "LEVEL 02 // DUAL ACCESS CONTROL: MANAGE BOTH TARGETS & RESPOND TO HAZARDS"
        : "LEVEL 01 // STEP 1: SELECT TARGET -> STEP 2: ASSIGN PERMISSION",
      28,
      25
    );

    const securedCount = state.targets.filter((t) => t.status === "secured").length;
    const remainingCount = state.targets.length - securedCount;
    ctx.fillStyle = "#cbd5e1";
    ctx.font = '700 12px "Cascadia Code", Consolas, monospace';
    ctx.textAlign = "right";
    ctx.fillText(
      `SECURED: ${securedCount}  |  REMAINING: ${remainingCount}`,
      LOGICAL_WIDTH - 28,
      25
    );
    ctx.textAlign = "left";
  }

  function drawLevel1Routes() {
    const routes = [
      [
        [284, 180],
        [300, 180],
        [300, 208],
        [402, 208],
        [402, 132],
        [414, 132],
      ],
      [
        [284, 300],
        [300, 300],
        [300, 356],
        [402, 356],
        [402, 290],
        [414, 290],
      ],
      [
        [714, 132],
        [794, 132],
      ],
      [
        [714, 290],
        [720, 290],
        [720, 336],
        [784, 336],
        [784, 290],
        [794, 290],
      ],
    ];

    ctx.save();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(56, 189, 248, 0.34)";
    ctx.setLineDash([7, 5]);

    for (const path of routes) {
      ctx.beginPath();
      ctx.moveTo(path[0][0], path[0][1]);
      for (let i = 1; i < path.length; i++) {
        ctx.lineTo(path[i][0], path[i][1]);
      }
      ctx.stroke();
    }

    ctx.setLineDash([]);
    ctx.fillStyle = "#38bdf8";
    const junctions = [
      [300, 208],
      [402, 208],
      [402, 356],
      [784, 336],
    ];
    for (const [jx, jy] of junctions) {
      ctx.beginPath();
      ctx.arc(jx, jy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawLevel2Routes() {
    ctx.save();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = "rgba(56, 189, 248, 0.36)";
    ctx.setLineDash([7, 5]);

    const channels = [
      [
        [284, 125],
        [322, 125],
      ],
      [
        [284, 293],
        [322, 293],
      ],
      [
        [734, 125],
        [754, 125],
      ],
      [
        [734, 293],
        [754, 293],
      ],
    ];

    for (const path of channels) {
      ctx.beginPath();
      ctx.moveTo(path[0][0], path[0][1]);
      ctx.lineTo(path[1][0], path[1][1]);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSecurityConsole() {
    const c = CONSOLE_BOX;
    const selected = getSelectedTarget();
    const securedCount = state.targets.filter((t) => t.status === "secured").length;
    const unsafeCount = state.targets.filter((t) => t.status === "unsafe").length;

    drawRoundedRect(c.x, c.y, c.width, c.height, 12);
    ctx.fillStyle = "#0e1a2e";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = state.level === 2 ? "#f59e0b" : "#38bdf8";
    ctx.stroke();

    // Header band
    drawRoundedRect(c.x + 12, c.y + 12, c.width - 24, 32, 6);
    ctx.fillStyle =
      state.level === 2 ? "rgba(245, 158, 11, 0.14)" : "rgba(56, 189, 248, 0.14)";
    ctx.fill();

    ctx.fillStyle = state.level === 2 ? "#fbbf24" : "#00e5ff";
    ctx.font = '700 13px "Cascadia Code", Consolas, monospace';
    ctx.fillText(c.title, c.x + 22, c.y + 33);

    // Code & progress summary
    ctx.fillStyle = "#94b0d1";
    ctx.font = '600 11px "Cascadia Code", Consolas, monospace';
    ctx.fillText(
      state.level === 2 ? "NODE-00 // DUAL MONITOR" : "NODE-00 // ROOT",
      c.x + 14,
      c.y + 62
    );

    ctx.fillStyle = securedCount === state.targets.length ? "#22c55e" : "#38bdf8";
    ctx.textAlign = "right";
    ctx.fillText(`${securedCount}/${state.targets.length} SECURED`, c.x + c.width - 14, c.y + 62);
    ctx.textAlign = "left";

    // Target Queue List inside Console
    ctx.fillStyle = "#7ea0c4";
    ctx.font = '700 10px "Cascadia Code", Consolas, monospace';
    ctx.fillText(
      state.level === 2 ? "SIMULTANEOUS CHANNELS" : "TARGET SEQUENCE QUEUE",
      c.x + 14,
      c.y + 84
    );

    state.targets.forEach((target, idx) => {
      const rowY = c.y + 94 + idx * 34;
      const isSelected = target.id === state.selectedTargetId;

      drawRoundedRect(c.x + 14, rowY, c.width - 28, 28, 6);
      ctx.fillStyle = isSelected ? "rgba(0, 229, 255, 0.16)" : "#081222";
      ctx.fill();
      ctx.lineWidth = isSelected ? 1.6 : 1;
      ctx.strokeStyle = isSelected
        ? "#00e5ff"
        : target.status === "secured"
        ? "rgba(34, 197, 94, 0.5)"
        : target.status === "unsafe"
        ? "rgba(239, 68, 68, 0.55)"
        : "rgba(56, 189, 248, 0.22)";
      ctx.stroke();

      const dotColor =
        target.status === "secured"
          ? "#22c55e"
          : target.status === "unsafe"
          ? "#ef4444"
          : isSelected
          ? "#00e5ff"
          : "#64748b";
      ctx.fillStyle = dotColor;
      ctx.beginPath();
      ctx.arc(c.x + 26, rowY + 14, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#e2e8f0";
      ctx.font = '700 11px "Cascadia Code", Consolas, monospace';
      ctx.fillText(`${target.tag} ${target.name}`, c.x + 38, rowY + 18);

      ctx.textAlign = "right";
      ctx.font = '700 10px "Cascadia Code", Consolas, monospace';
      if (target.status === "secured") {
        ctx.fillStyle = "#4ade80";
        ctx.fillText("OK", c.x + c.width - 24, rowY + 18);
      } else if (target.status === "unsafe") {
        ctx.fillStyle = "#f87171";
        ctx.fillText("GAP", c.x + c.width - 24, rowY + 18);
      } else {
        ctx.fillStyle = "#64748b";
        ctx.fillText("WAIT", c.x + c.width - 24, rowY + 18);
      }
      ctx.textAlign = "left";
    });

    // Level 2 Security Status & Gap Breach Timer Box
    if (state.level === 2) {
      const secY = c.y + 170;
      drawRoundedRect(c.x + 14, secY, c.width - 28, 70, 8);
      ctx.fillStyle =
        unsafeCount > 0
          ? "rgba(127, 29, 29, 0.4)"
          : state.hazardState.mode === "warning"
          ? "rgba(120, 53, 15, 0.35)"
          : "rgba(20, 83, 45, 0.28)";
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle =
        unsafeCount > 0
          ? "#ef4444"
          : state.hazardState.mode === "warning"
          ? "#f59e0b"
          : "#22c55e";
      ctx.stroke();

      ctx.fillStyle = "#94a3b8";
      ctx.font = '700 9.5px "Cascadia Code", Consolas, monospace';
      ctx.fillText("SECURITY STATUS", c.x + 24, secY + 17);

      if (unsafeCount > 0) {
        const secsLeft = Math.max(0, LEVEL2_MAX_GAP_SECONDS - state.gapSeconds);
        ctx.fillStyle = "#fca5a5";
        ctx.font = '700 12px "Cascadia Code", Consolas, monospace';
        ctx.fillText(`GAP ACTIVE — BREACH IN ${secsLeft}s`, c.x + 24, secY + 37);

        // Breach progress bar
        const barX = c.x + 24;
        const barY = secY + 47;
        const barW = c.width - 48;
        drawRoundedRect(barX, barY, barW, 10, 4);
        ctx.fillStyle = "#060c17";
        ctx.fill();

        const ratio = Math.max(0, Math.min(1, secsLeft / LEVEL2_MAX_GAP_SECONDS));
        drawRoundedRect(barX, barY, Math.max(6, barW * ratio), 10, 4);
        ctx.fillStyle = secsLeft <= 4 ? "#ef4444" : "#f59e0b";
        ctx.fill();
      } else if (state.hazardState.mode === "warning") {
        ctx.fillStyle = "#fcd34d";
        ctx.font = '700 12px "Cascadia Code", Consolas, monospace';
        ctx.fillText("SAFE — HAZARD WARNING", c.x + 24, secY + 38);
        ctx.fillStyle = "#cbd5e1";
        ctx.font = '500 11px "Segoe UI", system-ui, sans-serif';
        ctx.fillText("Prepare to adjust target permissions.", c.x + 24, secY + 56);
      } else {
        ctx.fillStyle = "#4ade80";
        ctx.font = '700 12px "Cascadia Code", Consolas, monospace';
        ctx.fillText("SAFE — NO ACTIVE GAPS", c.x + 24, secY + 38);
        ctx.fillStyle = "#cbd5e1";
        ctx.font = '500 11px "Segoe UI", system-ui, sans-serif';
        ctx.fillText("Dual channels within policy limits.", c.x + 24, secY + 56);
      }
    }

    // Active Selection Inspector Box
    const inspY = state.level === 2 ? c.y + 248 : c.y + 242;
    const inspH = state.level === 2 ? 112 : 116;
    drawRoundedRect(c.x + 14, inspY, c.width - 28, inspH, 8);
    ctx.fillStyle = "#060c17";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = selected ? "rgba(0, 229, 255, 0.45)" : "rgba(56, 189, 248, 0.25)";
    ctx.stroke();

    ctx.fillStyle = "#38bdf8";
    ctx.font = '700 10px "Cascadia Code", Consolas, monospace';
    ctx.fillText("ACTIVE INSPECTOR", c.x + 24, inspY + 18);

    if (!selected) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = '500 12px "Segoe UI", system-ui, sans-serif';
      drawWrappedText(
        "No target selected. Click a target node on the grid to inspect and assign permissions.",
        c.x + 24,
        inspY + 42,
        c.width - 48,
        18,
        3
      );
    } else {
      const reqPerm = PERMISSION_MAP[selected.requiredPermission];
      const assignedPerm = selected.assignedPermission
        ? PERMISSION_MAP[selected.assignedPermission]
        : null;

      ctx.fillStyle = "#f8fafc";
      ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`${selected.tag} ${selected.name}`, c.x + 24, inspY + 40);

      ctx.fillStyle = "#9fb6d1";
      ctx.font = '500 11px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`${selected.id} • ${selected.role}`, c.x + 24, inspY + 57);

      ctx.fillStyle = reqPerm.color;
      ctx.font = '700 11px "Cascadia Code", Consolas, monospace';
      ctx.fillText(`REQUIRED : ${reqPerm.label.toUpperCase()}`, c.x + 24, inspY + 79);

      ctx.fillStyle =
        selected.status === "secured"
          ? "#4ade80"
          : selected.status === "unsafe"
          ? "#f87171"
          : "#94a3b8";
      ctx.fillText(
        `ASSIGNED : ${assignedPerm ? assignedPerm.label.toUpperCase() : "NONE"}`,
        c.x + 24,
        inspY + 98
      );
    }
  }

  function drawStaticObstacles() {
    if (state.level === 2) {
      const wall = LEVEL2_ISOLATION_WALL;
      drawRoundedRect(wall.x, wall.y, wall.width, wall.height, 6);
      ctx.fillStyle = "#182234";
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = "#64748b";
      ctx.stroke();

      ctx.fillStyle = "#94a3b8";
      ctx.font = '700 10px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.fillText(wall.label, wall.x + wall.width / 2, wall.y + 14);
      ctx.textAlign = "left";
      return;
    }

    for (const obs of LEVEL1_OBSTACLES) {
      drawRoundedRect(obs.x, obs.y, obs.width, obs.height, 8);
      ctx.fillStyle = "#182234";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#64748b";
      ctx.stroke();

      ctx.save();
      drawRoundedRect(obs.x + 2, obs.y + 2, obs.width - 4, obs.height - 4, 6);
      ctx.clip();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
      ctx.lineWidth = 8;
      for (let i = -obs.height; i < obs.width + obs.height; i += 20) {
        ctx.beginPath();
        ctx.moveTo(obs.x + i, obs.y);
        ctx.lineTo(obs.x + i - obs.height, obs.y + obs.height);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = "#e2e8f0";
      ctx.font = '700 11px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = "center";
      if (obs.vertical) {
        ctx.fillText("VAULT", obs.x + obs.width / 2, obs.y + obs.height / 2 - 8);
        ctx.fillText("WALL", obs.x + obs.width / 2, obs.y + obs.height / 2 + 8);
        ctx.fillStyle = "#94a3b8";
        ctx.font = '600 9px "Cascadia Code", Consolas, monospace';
        ctx.fillText(obs.sublabel, obs.x + obs.width / 2, obs.y + obs.height / 2 + 26);
      } else {
        ctx.fillText(obs.label, obs.x + obs.width / 2, obs.y + obs.height / 2 - 3);
        ctx.fillStyle = "#94a3b8";
        ctx.font = '600 9px "Cascadia Code", Consolas, monospace';
        ctx.fillText(obs.sublabel, obs.x + obs.width / 2, obs.y + obs.height / 2 + 14);
      }
      ctx.textAlign = "left";
    }
  }

  function drawLevel2HazardMonitor() {
    if (state.level !== 2) return;

    const p = LEVEL2_HAZARD_PANEL;
    const h = state.hazardState;
    const isWarn = h.mode === "warning";
    const isActive = h.mode === "active";

    const accent = isActive ? "#ef4444" : isWarn ? "#f59e0b" : "#38bdf8";

    drawRoundedRect(p.x, p.y, p.width, p.height, 12);
    ctx.fillStyle = "#0c182c";
    ctx.fill();
    ctx.lineWidth = isActive || isWarn ? 2 : 1.5;
    ctx.strokeStyle = accent;
    ctx.stroke();

    // Header
    drawRoundedRect(p.x + 12, p.y + 12, p.width - 24, 30, 6);
    ctx.fillStyle = isActive
      ? "rgba(239, 68, 68, 0.16)"
      : isWarn
      ? "rgba(245, 158, 11, 0.16)"
      : "rgba(56, 189, 248, 0.12)";
    ctx.fill();

    ctx.fillStyle = accent;
    ctx.font = '700 12px "Cascadia Code", Consolas, monospace';
    ctx.fillText("DYNAMIC HAZARD MONITOR", p.x + 22, p.y + 31);

    // Moving Threat Scanner Rail
    const railBoxY = p.y + 52;
    drawRoundedRect(p.x + 12, railBoxY, p.width - 24, 114, 8);
    ctx.fillStyle = "#060c17";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
    ctx.stroke();

    const railX = p.x + 48;
    const nodeAY = railBoxY + 30;
    const nodeBY = railBoxY + 84;

    // Vertical scanner track
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(railX, nodeAY);
    ctx.lineTo(railX, nodeBY);
    ctx.stroke();

    // Channel A & B markers on scanner
    [
      { label: "CH #A: OPS CONSOLE (APP-501)", id: "APP-501", y: nodeAY },
      { label: "CH #B: CORE LEDGER (DB-602)", id: "DB-602", y: nodeBY },
    ].forEach((ch) => {
      const targeted = h.targetId === ch.id && (isWarn || isActive);
      ctx.fillStyle = targeted ? accent : "#1e293b";
      ctx.beginPath();
      ctx.arc(railX, ch.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = targeted ? "#ffffff" : "#64748b";
      ctx.stroke();

      ctx.fillStyle = targeted ? "#ffffff" : "#94a3b8";
      ctx.font = '700 10.5px "Cascadia Code", Consolas, monospace';
      ctx.fillText(ch.label, railX + 20, ch.y + 4);
    });

    // Moving Threat Indicator position (0 -> A, 1 -> B)
    const normalizedSweep =
      state.scannerPhase <= 1 ? state.scannerPhase : 2 - state.scannerPhase;
    const threatY = nodeAY + (nodeBY - nodeAY) * normalizedSweep;

    ctx.save();
    ctx.fillStyle = accent;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(railX, threatY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#06101d";
    ctx.font = '800 10px "Cascadia Code", Consolas, monospace';
    ctx.textAlign = "center";
    ctx.fillText("!", railX, threatY + 3.5);
    ctx.textAlign = "left";

    // Hazard Explanation Card
    const msgY = p.y + 176;
    drawRoundedRect(p.x + 12, msgY, p.width - 24, 106, 8);
    ctx.fillStyle = isActive
      ? "rgba(127, 29, 29, 0.35)"
      : isWarn
      ? "rgba(120, 53, 15, 0.35)"
      : "#081222";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = accent;
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.font = '700 11px "Cascadia Code", Consolas, monospace';
    ctx.fillText(h.title, p.x + 22, msgY + 21);

    ctx.fillStyle = "#e2e8f0";
    ctx.font = '500 12px "Segoe UI", system-ui, sans-serif';
    drawWrappedText(h.message, p.x + 22, msgY + 42, p.width - 44, 17, 4);

    // Draw visual threat beam connecting Hazard Monitor to the targeted channel
    if ((isWarn || isActive) && h.targetId) {
      const target = state.targets.find((t) => t.id === h.targetId);
      if (target) {
        const badge = getAssignedBadgeRect(target);
        const beamY = badge.y + badge.height / 2;
        ctx.save();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(p.x, beamY);
        ctx.lineTo(badge.x + badge.width, beamY);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawTargetIcon(x, y, kind, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = "rgba(56, 189, 248, 0.1)";
    ctx.lineWidth = 1.6;

    drawRoundedRect(x, y, 34, 34, 7);
    ctx.fill();
    ctx.stroke();

    const cx = x + 17;
    const cy = y + 17;
    ctx.fillStyle = color;

    if (kind === "USER") {
      ctx.beginPath();
      ctx.arc(cx, cy - 5, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy + 9, 8.5, Math.PI, 0);
      ctx.fill();
    } else {
      ctx.strokeRect(cx - 8, cy - 8, 16, 16);
      ctx.fillRect(cx - 5, cy - 4, 10, 2.5);
      ctx.fillRect(cx - 5, cy + 1.5, 10, 2.5);
    }
    ctx.restore();
  }

  function drawAssignedBadgeBesideTarget(target, isSelected, isHovered) {
    const box = getAssignedBadgeRect(target);
    const assigned = target.assignedPermission
      ? PERMISSION_MAP[target.assignedPermission]
      : null;

    ctx.save();
    ctx.strokeStyle =
      target.status === "secured"
        ? "#22c55e"
        : target.status === "unsafe"
        ? "#ef4444"
        : isSelected
        ? "#00e5ff"
        : "rgba(148, 163, 184, 0.4)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(target.x + target.width, target.y + target.height / 2);
    ctx.lineTo(box.x, target.y + target.height / 2);
    ctx.stroke();

    drawRoundedRect(box.x, box.y, box.width, box.height, 8);
    if (target.status === "secured") {
      ctx.fillStyle = "rgba(20, 83, 45, 0.35)";
    } else if (target.status === "unsafe") {
      ctx.fillStyle = "rgba(127, 29, 29, 0.38)";
    } else {
      ctx.fillStyle = "#0a1526";
    }
    ctx.fill();

    ctx.lineWidth = isSelected || isHovered ? 2 : 1.4;
    ctx.strokeStyle =
      target.status === "secured"
        ? "#22c55e"
        : target.status === "unsafe"
        ? "#ef4444"
        : isSelected
        ? "#00e5ff"
        : "rgba(148, 163, 184, 0.35)";
    ctx.stroke();

    ctx.textAlign = "center";
    const cx = box.x + box.width / 2;

    ctx.fillStyle = "#94a3b8";
    ctx.font = '700 9px "Cascadia Code", Consolas, monospace';
    ctx.fillText("ASSIGNED", cx, box.y + 18);

    if (assigned) {
      drawRoundedRect(box.x + 8, box.y + 30, box.width - 16, 28, 5);
      ctx.fillStyle = assigned.color;
      ctx.fill();

      ctx.fillStyle = "#06101d";
      ctx.font = '800 11px "Cascadia Code", Consolas, monospace';
      ctx.fillText(assigned.code, cx, box.y + 48);

      ctx.font = '700 10px "Cascadia Code", Consolas, monospace';
      if (target.status === "secured") {
        ctx.fillStyle = "#4ade80";
        ctx.fillText("✓ SECURED", cx, box.y + 82);
      } else {
        ctx.fillStyle = "#fca5a5";
        ctx.fillText("! UNSAFE", cx, box.y + 82);
      }
    } else {
      drawRoundedRect(box.x + 8, box.y + 30, box.width - 16, 28, 5);
      ctx.fillStyle = "#060c17";
      ctx.fill();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.3)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = "#64748b";
      ctx.font = '700 10px "Cascadia Code", Consolas, monospace';
      ctx.fillText("NONE", cx, box.y + 48);

      ctx.fillStyle = "#64748b";
      ctx.font = '600 9px "Cascadia Code", Consolas, monospace';
      ctx.fillText("PENDING", cx, box.y + 82);
    }

    ctx.textAlign = "left";
    ctx.restore();
  }

  function drawTargets() {
    for (const target of state.targets) {
      const isSelected = target.id === state.selectedTargetId;
      const isHovered = target.id === state.hoveredTargetId;
      const reqPerm = PERMISSION_MAP[target.requiredPermission];
      const isHazardWarn =
        state.level === 2 &&
        state.hazardState.mode === "warning" &&
        state.hazardState.targetId === target.id;

      let borderColor = "rgba(56, 189, 248, 0.42)";
      let fillColor = "#0d1a2e";

      if (target.status === "secured") {
        borderColor = isHazardWarn ? "#f59e0b" : "#22c55e";
        fillColor = "#0b221e";
      } else if (target.status === "unsafe") {
        borderColor = "#ef4444";
        fillColor = "#231118";
      } else if (isHazardWarn) {
        borderColor = "#f59e0b";
        fillColor = "#221a0f";
      } else if (isSelected) {
        borderColor = "#00e5ff";
        fillColor = "#10243d";
      } else if (isHovered) {
        borderColor = "#7dd3fc";
        fillColor = "#102037";
      }

      if (isSelected) {
        ctx.save();
        drawRoundedRect(target.x - 4, target.y - 4, target.width + 8, target.height + 8, 13);
        ctx.strokeStyle = "#00e5ff";
        ctx.lineWidth = 2.4;
        ctx.shadowColor = "rgba(0, 229, 255, 0.55)";
        ctx.shadowBlur = 12;
        ctx.stroke();
        ctx.restore();
      }

      drawRoundedRect(target.x, target.y, target.width, target.height, 10);
      ctx.fillStyle = fillColor;
      ctx.fill();
      ctx.lineWidth = isSelected || isHovered ? 2 : 1.6;
      ctx.strokeStyle = borderColor;
      ctx.stroke();

      // Top row: Tag + ID on left, state badge on right
      ctx.fillStyle = isSelected ? "#00e5ff" : "#7dd3fc";
      ctx.font = '700 11px "Cascadia Code", Consolas, monospace';
      ctx.fillText(`${target.tag} ${target.id}`, target.x + 12, target.y + 21);

      let pillText = target.kind;
      let pillBg = "rgba(56, 189, 248, 0.14)";
      let pillColor = "#7dd3fc";

      if (isHazardWarn) {
        pillText = target.hazardTag || "WARNING";
        pillBg = "#f59e0b";
        pillColor = "#06101d";
      } else if (isSelected) {
        pillText = "SELECTED";
        pillBg = "#00e5ff";
        pillColor = "#06101d";
      } else if (target.status === "secured") {
        pillText = "SECURED";
        pillBg = "rgba(34, 197, 94, 0.22)";
        pillColor = "#4ade80";
      } else if (target.status === "unsafe") {
        pillText = "GAP";
        pillBg = "rgba(239, 68, 68, 0.24)";
        pillColor = "#fca5a5";
      }

      const pillW = 72;
      drawRoundedRect(target.x + target.width - pillW - 10, target.y + 8, pillW, 18, 4);
      ctx.fillStyle = pillBg;
      ctx.fill();

      ctx.fillStyle = pillColor;
      ctx.font = '800 9.5px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.fillText(pillText, target.x + target.width - pillW / 2 - 10, target.y + 20);
      ctx.textAlign = "left";

      // Icon + Name + Role
      const iconColor =
        target.status === "secured"
          ? "#22c55e"
          : target.status === "unsafe"
          ? "#ef4444"
          : "#38bdf8";
      drawTargetIcon(target.x + 12, target.y + 32, target.kind, iconColor);

      ctx.fillStyle = "#f1f5f9";
      ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(target.name, target.x + 56, target.y + 47);

      ctx.fillStyle = "#9fb6d1";
      ctx.font = '500 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(target.role, target.x + 56, target.y + 64);

      // Required Permission Bar inside Target Card
      const reqBarY = target.y + target.height - 46;
      drawRoundedRect(target.x + 12, reqBarY, target.width - 24, 34, 6);
      ctx.fillStyle = "#060d19";
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
      ctx.stroke();

      ctx.fillStyle = "#8aa4c8";
      ctx.font = '700 10px "Cascadia Code", Consolas, monospace';
      ctx.fillText(
        target.hazardTag === "RESTRICTED" ? "NEW REQ:" : "REQUIRED:",
        target.x + 20,
        reqBarY + 21
      );

      drawRoundedRect(target.x + target.width - 84, reqBarY + 6, 64, 22, 5);
      ctx.fillStyle = reqPerm.color;
      ctx.fill();

      ctx.fillStyle = "#06101d";
      ctx.font = '800 11px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.fillText(reqPerm.code, target.x + target.width - 52, reqBarY + 21);
      ctx.textAlign = "left";

      drawAssignedBadgeBesideTarget(target, isSelected, isHovered);
    }
  }

  function drawFeedbackAndNextBar() {
    const b = FEEDBACK_BAR;
    const tone = state.feedback.tone;

    let borderColor = "rgba(56, 189, 248, 0.45)";
    let bgColor = "rgba(12, 24, 42, 0.94)";
    let badgeColor = "#38bdf8";

    if (tone === "success") {
      borderColor = "#22c55e";
      bgColor = "rgba(11, 35, 30, 0.95)";
      badgeColor = "#22c55e";
    } else if (tone === "warning") {
      borderColor = "#ef4444";
      bgColor = "rgba(42, 16, 24, 0.95)";
      badgeColor = "#ef4444";
    }

    drawRoundedRect(b.x, b.y, b.width, b.height, 10);
    ctx.fillStyle = bgColor;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = borderColor;
    ctx.stroke();

    drawRoundedRect(b.x + 8, b.y + 10, 5, b.height - 20, 3);
    ctx.fillStyle = badgeColor;
    ctx.fill();

    ctx.fillStyle = badgeColor;
    ctx.font = '700 11px "Cascadia Code", Consolas, monospace';
    ctx.fillText(state.feedback.title, b.x + 22, b.y + 21);

    ctx.fillStyle = "#e2e8f0";
    ctx.font = '500 12.5px "Segoe UI", system-ui, sans-serif';
    drawWrappedText(state.feedback.message, b.x + 22, b.y + 40, 600, 15, 2);

    // Next / Switch Target Button
    const nb = NEXT_BTN_BOX;
    const nextYOffset = state.pressedNextBtn ? 1.5 : 0;
    drawRoundedRect(nb.x, nb.y + nextYOffset, nb.width, nb.height, 7);
    ctx.fillStyle = state.pressedNextBtn
      ? "#0369a1"
      : state.hoveredNextBtn
      ? "#0ea5e9"
      : "#0284c7";
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = state.hoveredNextBtn ? "#7dd3fc" : "#38bdf8";
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(
      state.level === 2 ? "Switch Target" : "Next Target →",
      nb.x + nb.width / 2,
      nb.y + 23 + nextYOffset
    );
    ctx.textAlign = "left";
  }

  function drawPermissionDock() {
    const selected = getSelectedTarget();
    const cards = getPermissionCardRects();

    drawRoundedRect(DOCK_BOX.x, DOCK_BOX.y, DOCK_BOX.width, DOCK_BOX.height, 12);
    ctx.fillStyle = "rgba(12, 22, 38, 0.96)";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = selected ? "rgba(0, 229, 255, 0.5)" : "rgba(56, 189, 248, 0.35)";
    ctx.stroke();

    ctx.fillStyle = selected ? "#00e5ff" : "#38bdf8";
    ctx.font = '700 12px "Cascadia Code", Consolas, monospace';
    const dockHeader = selected
      ? `STEP 2: ASSIGN PERMISSION TO ${selected.tag} ${selected.name.toUpperCase()} (CLICK TO APPLY)`
      : "STEP 2: PERMISSION OPTIONS // FIRST SELECT A TARGET ABOVE (STEP 1)";
    ctx.fillText(dockHeader, DOCK_BOX.x + 18, DOCK_BOX.y + 25);

    for (const item of cards) {
      const { perm, x, y, width, height } = item;
      const isHovered = state.hoveredPermissionCode === perm.code;
      const isPressed = state.pressedPermissionCode === perm.code;
      const isActiveAssignment = selected && selected.assignedPermission === perm.code;
      const cardY = y + (isPressed ? 1.5 : 0);

      drawRoundedRect(x, cardY, width, height, 8);
      ctx.fillStyle = isPressed
        ? "rgba(56, 189, 248, 0.24)"
        : isActiveAssignment
        ? "rgba(56, 189, 248, 0.16)"
        : isHovered
        ? "#10213a"
        : "#081222";
      ctx.fill();

      ctx.lineWidth = isActiveAssignment || isHovered || isPressed ? 2.2 : 1.5;
      ctx.strokeStyle = isHovered || isPressed ? "#ffffff" : perm.color;
      ctx.stroke();

      drawRoundedRect(x + 12, cardY + 12, 64, 22, 5);
      ctx.fillStyle = perm.color;
      ctx.fill();

      ctx.fillStyle = "#06101d";
      ctx.font = '800 11px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.fillText(perm.code, x + 44, cardY + 27);
      ctx.textAlign = "left";

      ctx.fillStyle = "#f1f5f9";
      ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(perm.label, x + 86, cardY + 27);

      ctx.fillStyle = "#9fb6d1";
      ctx.font = '500 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(perm.desc, x + 14, cardY + 54);

      ctx.textAlign = "right";
      ctx.font = '700 9.5px "Cascadia Code", Consolas, monospace';
      if (isActiveAssignment) {
        ctx.fillStyle = "#00e5ff";
        ctx.fillText("ASSIGNED", x + width - 12, cardY + 54);
      } else {
        ctx.fillStyle = isHovered || isPressed ? "#f8fafc" : "#64748b";
        ctx.fillText("CLICK", x + width - 12, cardY + 54);
      }
      ctx.textAlign = "left";
    }
  }

  function renderScene() {
    configureCanvasResolution();
    drawBackgroundGrid();
    if (state.level === 2) {
      drawLevel2Routes();
    } else {
      drawLevel1Routes();
    }
    drawSecurityConsole();
    drawStaticObstacles();
    drawLevel2HazardMonitor();
    drawTargets();
    drawFeedbackAndNextBar();
    drawPermissionDock();
  }

  /* ------------------------------------------------------------------------
     Mouse Hit Detection & Interaction
     ------------------------------------------------------------------------ */

  function getCanvasCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * LOGICAL_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * LOGICAL_HEIGHT,
    };
  }

  function pointInRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.width && py >= rect.y && py <= rect.y + rect.height;
  }

  function hitTest(x, y) {
    for (const target of state.targets) {
      const badgeRect = getAssignedBadgeRect(target);
      if (pointInRect(x, y, target) || pointInRect(x, y, badgeRect)) {
        return { type: "target", id: target.id };
      }
    }

    for (let idx = 0; idx < state.targets.length; idx++) {
      const queueRowRect = {
        x: CONSOLE_BOX.x + 14,
        y: CONSOLE_BOX.y + 94 + idx * 34,
        width: CONSOLE_BOX.width - 28,
        height: 28,
      };
      if (pointInRect(x, y, queueRowRect)) {
        return { type: "target", id: state.targets[idx].id };
      }
    }

    for (const card of getPermissionCardRects()) {
      if (pointInRect(x, y, card)) {
        return { type: "permission", code: card.perm.code };
      }
    }

    if (pointInRect(x, y, NEXT_BTN_BOX)) {
      return { type: "next" };
    }

    return null;
  }

  function handleCanvasMouseMove(event) {
    if (state.phase !== "playing") {
      canvas.style.cursor = "default";
      return;
    }

    const { x, y } = getCanvasCoords(event);
    const hit = hitTest(x, y);

    const nextHoverTarget = hit && hit.type === "target" ? hit.id : null;
    const nextHoverPerm = hit && hit.type === "permission" ? hit.code : null;
    const nextHoverBtn = Boolean(hit && hit.type === "next");

    canvas.style.cursor = hit ? "pointer" : "default";

    if (
      nextHoverTarget !== state.hoveredTargetId ||
      nextHoverPerm !== state.hoveredPermissionCode ||
      nextHoverBtn !== state.hoveredNextBtn
    ) {
      state.hoveredTargetId = nextHoverTarget;
      state.hoveredPermissionCode = nextHoverPerm;
      state.hoveredNextBtn = nextHoverBtn;
      renderScene();
    }
  }

  function handleCanvasMouseLeave() {
    if (
      state.hoveredTargetId ||
      state.hoveredPermissionCode ||
      state.hoveredNextBtn ||
      state.pressedTargetId ||
      state.pressedPermissionCode ||
      state.pressedNextBtn
    ) {
      state.hoveredTargetId = null;
      state.hoveredPermissionCode = null;
      state.hoveredNextBtn = false;
      state.pressedTargetId = null;
      state.pressedPermissionCode = null;
      state.pressedNextBtn = false;
      canvas.style.cursor = "default";
      renderScene();
    }
  }

  function handleCanvasMouseDown(event) {
    if (state.phase !== "playing") return;

    const { x, y } = getCanvasCoords(event);
    const hit = hitTest(x, y);
    state.pressedTargetId = hit && hit.type === "target" ? hit.id : null;
    state.pressedPermissionCode = hit && hit.type === "permission" ? hit.code : null;
    state.pressedNextBtn = Boolean(hit && hit.type === "next");
    if (hit) {
      renderScene();
    }
  }

  function clearCanvasPressState() {
    if (state.pressedTargetId || state.pressedPermissionCode || state.pressedNextBtn) {
      state.pressedTargetId = null;
      state.pressedPermissionCode = null;
      state.pressedNextBtn = false;
      if (state.phase === "playing") {
        renderScene();
      }
    }
  }

  function handleCanvasClick(event) {
    if (state.phase !== "playing") return;

    const { x, y } = getCanvasCoords(event);
    const hit = hitTest(x, y);
    if (!hit) return;

    if (hit.type === "target") {
      selectTarget(hit.id);
    } else if (hit.type === "permission") {
      assignPermissionToSelected(hit.code);
    } else if (hit.type === "next") {
      advanceToNextTarget();
    }
  }

  /* ------------------------------------------------------------------------
     Screen Navigation & Event Listeners
     ------------------------------------------------------------------------ */

  function showGameScreenLevel1() {
    startScreen.classList.add("hidden");
    gameScreen.classList.remove("hidden");
    startLevel1();
  }

  function showStartScreen() {
    stopTimer();
    stopAnimationLoop();
    state.phase = "idle";
    hideResultOverlays();
    gameScreen.classList.add("hidden");
    startScreen.classList.remove("hidden");
  }

  startGameBtn.addEventListener("click", showGameScreenLevel1);
  backToMenuBtn.addEventListener("click", showStartScreen);
  restartLevelBtn.addEventListener("click", restartCurrentLevel);

  winRestartBtn.addEventListener("click", startLevel1);
  winContinueBtn.addEventListener("click", startLevel2);

  loseRestartBtn.addEventListener("click", restartCurrentLevel);
  loseMenuBtn.addEventListener("click", showStartScreen);

  finalRestartBtn.addEventListener("click", startLevel2);
  finalMenuBtn.addEventListener("click", showStartScreen);

  canvas.addEventListener("mousemove", handleCanvasMouseMove);
  canvas.addEventListener("mouseleave", handleCanvasMouseLeave);
  canvas.addEventListener("mousedown", handleCanvasMouseDown);
  window.addEventListener("mouseup", clearCanvasPressState);
  canvas.addEventListener("click", handleCanvasClick);

  window.addEventListener("resize", () => {
    if (!gameScreen.classList.contains("hidden")) {
      renderScene();
    }
  });
})();
