(() => {
  "use strict";

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const temple = $("#temple");
  const sceneImage = $("#scene-image");
  const sceneStatus = $("#scene-status");
  const toast = $("#toast");
  const soundToggle = $("#sound-toggle");
  const soundLabel = $("#sound-label");
  const gestureFeedback = $("#gesture-feedback");
  const gestureText = $("#gesture-text");
  const meditationDialog = $("#meditation-dialog");
  const breathVisual = $("#breath-visual");
  const breathPhase = $("#breath-phase");
  const breathCount = $("#breath-count");
  const meditationGuide = $("#meditation-guide");
  const meditationStart = $("#meditation-start");
  const woodfishStriker = $("#woodfish-striker");
  const woodfishCount = $("#woodfish-count");
  const woodfishSoundReminder = $("#woodfish-sound-reminder");
  const beadsOrbit = $("#beads-orbit");
  const beadCount = $("#bead-count");
  const beadMessage = $("#bead-message");
  const beadNext = $("#bead-next");
  const beadsReset = $("#beads-reset");
  const storageKey = "still-temple.beads.v1";

  let toastTimer;
  let gestureTimer;
  let audioContext;
  let masterGain;
  let soundEnabled = false;
  let woodfishStrikes = 0;
  let beadTotal = loadBeadTotal();
  let meditationTimer;
  let meditationEndAt = 0;
  let meditationRemaining = 60;

  function showToast(message) {
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add("is-visible");
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2600);
  }

  function markSceneLoaded() {
    if (sceneImage.naturalWidth > 0) {
      sceneImage.classList.add("is-loaded");
      sceneStatus.classList.add("is-hidden");
    } else {
      sceneStatus.textContent = "山寺隐于雾中 · 仍可静修";
      sceneStatus.classList.add("is-error");
    }
  }

  if (sceneImage.complete) {
    markSceneLoaded();
  } else {
    sceneImage.addEventListener("load", markSceneLoaded, { once: true });
    sceneImage.addEventListener("error", markSceneLoaded, { once: true });
  }

  function updateClock() {
    const now = new Date();
    const clock = $("#local-time");
    clock.textContent = new Intl.DateTimeFormat("zh-CN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(now);
    clock.dateTime = now.toISOString();
  }

  updateClock();
  window.setInterval(updateClock, 30000);

  function openDialog(id) {
    const dialog = document.getElementById(id);
    if (!dialog || dialog.open) return;
    dialog.showModal();
  }

  $$('[data-open]').forEach((button) => {
    button.addEventListener("click", () => openDialog(button.dataset.open));
  });

  $$('dialog').forEach((dialog) => {
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      const outside = event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom;
      if (outside) dialog.close();
    });
  });

  $$('[data-close]').forEach((button) => {
    button.addEventListener("click", () => button.closest("dialog").close());
  });

  function ensureAudio() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;

    if (!audioContext) {
      audioContext = new AudioContextClass();
      masterGain = audioContext.createGain();
      masterGain.gain.value = 0;
      masterGain.connect(audioContext.destination);
    }

    if (audioContext.state === "suspended") {
      audioContext.resume().catch(() => {});
    }
    return true;
  }

  function setSound(enabled, announce = true) {
    if (enabled && !ensureAudio()) {
      showToast("当前浏览器暂不支持声音，仍可静修。 ");
      return false;
    }

    soundEnabled = enabled;
    soundToggle.setAttribute("aria-pressed", String(enabled));
    soundToggle.setAttribute("aria-label", enabled ? "关闭声音" : "开启声音");
    soundLabel.textContent = enabled ? "声音已开" : "开启声音";
    woodfishSoundReminder.textContent = enabled ? "声音已开启，轻敲即可听见" : "轻敲时将自动开启声音";

    if (masterGain) {
      masterGain.gain.cancelScheduledValues(audioContext.currentTime);
      masterGain.gain.setValueAtTime(enabled ? 0.52 : 0, audioContext.currentTime);
    }

    if (announce) showToast(enabled ? "声音已开启。" : "已回到静音。 ");
    return true;
  }

  soundToggle.addEventListener("click", () => setSound(!soundEnabled));

  function playWoodenFish() {
    if (!soundEnabled && !setSound(true, false)) return;
    if (!audioContext || !masterGain) return;

    const now = audioContext.currentTime;
    const body = audioContext.createOscillator();
    const overtone = audioContext.createOscillator();
    const bodyGain = audioContext.createGain();
    const overtoneGain = audioContext.createGain();

    body.type = "sine";
    body.frequency.setValueAtTime(205, now);
    body.frequency.exponentialRampToValueAtTime(92, now + 0.32);
    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.9, now + 0.006);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);

    overtone.type = "triangle";
    overtone.frequency.setValueAtTime(680, now);
    overtone.frequency.exponentialRampToValueAtTime(310, now + 0.12);
    overtoneGain.gain.setValueAtTime(0.0001, now);
    overtoneGain.gain.exponentialRampToValueAtTime(0.2, now + 0.003);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    body.connect(bodyGain).connect(masterGain);
    overtone.connect(overtoneGain).connect(masterGain);
    body.start(now);
    overtone.start(now);
    body.stop(now + 0.55);
    overtone.stop(now + 0.2);
  }

  woodfishStriker.addEventListener("click", () => {
    woodfishStrikes += 1;
    woodfishCount.textContent = String(woodfishStrikes);
    playWoodenFish();

    if (!reducedMotion.matches) {
      woodfishStriker.classList.remove("is-struck");
      void woodfishStriker.offsetWidth;
      woodfishStriker.classList.add("is-struck");
    }
  });

  function practiceGesture(type, button) {
    const messages = {
      greet: "合十，愿此刻心无挂碍。",
      bow: "一礼，放下纷扰。",
    };

    window.clearTimeout(gestureTimer);
    gestureText.textContent = messages[type];
    gestureFeedback.classList.add("is-visible");
    button.classList.add("is-active");
    temple.classList.toggle("is-bowing", type === "bow");

    gestureTimer = window.setTimeout(() => {
      gestureFeedback.classList.remove("is-visible");
      button.classList.remove("is-active");
      temple.classList.remove("is-bowing");
    }, type === "bow" ? 1800 : 1500);
  }

  $$('[data-gesture]').forEach((button) => {
    button.addEventListener("click", () => practiceGesture(button.dataset.gesture, button));
  });

  function formatTime(seconds) {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  }

  function renderMeditation() {
    breathCount.textContent = formatTime(meditationRemaining);
    const elapsed = 60 - meditationRemaining;
    const phaseTime = elapsed % 12;
    let phase = "ready";

    if (meditationRemaining === 0) {
      breathPhase.textContent = "这一刻，已足够。";
      meditationGuide.textContent = "带着这份安静，慢慢回到当下。";
      return;
    }

    if (phaseTime < 4) {
      phase = "inhale";
      breathPhase.textContent = "缓缓吸气";
      meditationGuide.textContent = "让光圈展开，也让身体慢慢放松。";
    } else if (phaseTime < 6) {
      phase = "hold";
      breathPhase.textContent = "轻轻停驻";
      meditationGuide.textContent = "不必用力，只是安静地停在这里。";
    } else {
      phase = "exhale";
      breathPhase.textContent = "慢慢呼气";
      meditationGuide.textContent = "把紧绷与杂念，随呼吸轻轻放下。";
    }
    breathVisual.dataset.phase = phase;
  }

  function pauseMeditation() {
    window.clearInterval(meditationTimer);
    meditationTimer = undefined;
    meditationRemaining = Math.max(0, Math.ceil((meditationEndAt - Date.now()) / 1000));
    breathVisual.classList.add("is-paused");
    meditationStart.textContent = "继续静坐";
    breathPhase.textContent = "暂且停下";
    meditationGuide.textContent = "准备好时，再从这一口呼吸继续。";
  }

  function tickMeditation() {
    meditationRemaining = Math.max(0, Math.ceil((meditationEndAt - Date.now()) / 1000));
    renderMeditation();

    if (meditationRemaining === 0) {
      window.clearInterval(meditationTimer);
      meditationTimer = undefined;
      breathVisual.classList.remove("is-active", "is-paused");
      meditationStart.textContent = "再静坐一分钟";
    }
  }

  function startMeditation() {
    if (meditationTimer) {
      pauseMeditation();
      return;
    }

    if (meditationRemaining === 0) meditationRemaining = 60;
    meditationEndAt = Date.now() + meditationRemaining * 1000;
    breathVisual.classList.add("is-active");
    breathVisual.classList.remove("is-paused");
    meditationStart.textContent = "暂停片刻";
    renderMeditation();
    meditationTimer = window.setInterval(tickMeditation, 250);
  }

  function resetMeditation() {
    window.clearInterval(meditationTimer);
    meditationTimer = undefined;
    meditationRemaining = 60;
    breathVisual.classList.remove("is-active", "is-paused");
    breathVisual.dataset.phase = "ready";
    breathPhase.textContent = "准备好了吗？";
    breathCount.textContent = "1:00";
    meditationGuide.textContent = "放松肩膀，轻轻跟随光圈呼吸。";
    meditationStart.textContent = "开始静坐";
  }

  meditationStart.addEventListener("click", startMeditation);
  meditationDialog.addEventListener("close", resetMeditation);

  function loadBeadTotal() {
    try {
      const saved = Number.parseInt(window.localStorage.getItem(storageKey), 10);
      if (!Number.isFinite(saved)) return 0;
      return Math.min(108, Math.max(0, saved));
    } catch {
      return 0;
    }
  }

  function saveBeadTotal() {
    try {
      window.localStorage.setItem(storageKey, String(beadTotal));
    } catch {
      // The practice still works when storage is unavailable.
    }
  }

  for (let index = 0; index < 108; index += 1) {
    const bead = document.createElement("span");
    bead.className = "bead";
    bead.style.setProperty("--i", String(index));
    beadsOrbit.appendChild(bead);
  }

  const beadElements = $$(".bead");

  function renderBeads() {
    beadCount.textContent = String(beadTotal);
    beadsOrbit.style.setProperty("--progress", String((beadTotal / 108) * 100));
    beadMessage.textContent = beadTotal === 108 ? "一轮圆满，也是一念新生" : "一念一粒，不急不赶";
    beadNext.textContent = beadTotal === 108 ? "再持一轮" : "拨动一粒";

    beadElements.forEach((bead, index) => {
      bead.classList.toggle("is-passed", index < beadTotal);
      bead.classList.toggle("is-current", beadTotal > 0 && index === beadTotal - 1);
    });
  }

  beadNext.addEventListener("click", () => {
    beadTotal = beadTotal === 108 ? 1 : beadTotal + 1;
    saveBeadTotal();
    renderBeads();
    if (beadTotal === 108) showToast("一百零八粒，一轮圆满。 ");
  });

  beadsReset.addEventListener("click", () => {
    beadTotal = 0;
    saveBeadTotal();
    renderBeads();
    showToast("念珠已归零，可以慢慢重新开始。 ");
  });

  renderBeads();

  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    if ($("dialog[open]")) return;
    if (event.target instanceof HTMLElement && event.target.matches("input, textarea, select, [contenteditable='true']")) return;

    const keyActions = {
      "1": () => $('[data-gesture="greet"]').click(),
      "2": () => $('[data-gesture="bow"]').click(),
      "3": () => openDialog("woodfish-dialog"),
      "4": () => openDialog("beads-dialog"),
      m: () => soundToggle.click(),
      M: () => soundToggle.click(),
    };

    const action = keyActions[event.key];
    if (action) {
      event.preventDefault();
      action();
    }
  });

  if (window.matchMedia("(pointer: fine)").matches) {
    let parallaxFrame;
    temple.addEventListener("pointermove", (event) => {
      if (reducedMotion.matches || $("dialog[open]")) return;
      window.cancelAnimationFrame(parallaxFrame);
      parallaxFrame = window.requestAnimationFrame(() => {
        const x = ((event.clientX / window.innerWidth) - 0.5) * -10;
        const y = ((event.clientY / window.innerHeight) - 0.5) * -7;
        sceneImage.style.setProperty("--scene-x", `${x}px`);
        sceneImage.style.setProperty("--scene-y", `${y}px`);
      });
    });

    temple.addEventListener("pointerleave", () => {
      sceneImage.style.setProperty("--scene-x", "0px");
      sceneImage.style.setProperty("--scene-y", "0px");
    });
  }
})();
