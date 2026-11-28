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
  const ambienceStatus = $("#ambience-status");
  const templeBell = $("#temple-bell");
  const enterButton = $("#enter-temple");
  const arrival = $("#arrival");
  const arrivalStep = $("#arrival-step");
  const arrivalCopy = $("#arrival-copy");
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
  const beadsPractice = $("#beads-practice");
  const beadCount = $("#bead-count");
  const beadMessage = $("#bead-message");
  const beadNext = $("#bead-next");
  const beadsReset = $("#beads-reset");
  const storageKey = "still-temple.beads.v1";
  const meditationDuration = 15;
  const ambienceNames = { wind: "松风", stream: "溪流", birds: "鸟鸣" };
  const ambienceSettings = { wind: true, stream: true, birds: true };
  const ambienceChannels = new Map();

  let toastTimer;
  let gestureTimer;
  let audioContext;
  let masterGain;
  let soundEnabled = false;
  let woodfishStrikes = 0;
  let beadTotal = loadBeadTotal();
  let meditationTimer;
  let meditationEndAt = 0;
  let meditationRemaining = meditationDuration;
  let birdTimer;
  let bellTimer;
  let arrivalActive = false;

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

  function createNoiseBuffer(seconds, softened = false) {
    const length = Math.ceil(audioContext.sampleRate * seconds);
    const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
    const data = buffer.getChannelData(0);
    let previous = 0;

    for (let index = 0; index < length; index += 1) {
      const white = Math.random() * 2 - 1;
      if (softened) {
        previous = (previous + white * 0.018) / 1.018;
        data[index] = previous * 3.4;
      } else {
        data[index] = white * 0.55;
      }
    }
    return buffer;
  }

  function trackAmbientSource(name, source) {
    const channel = ambienceChannels.get(name);
    if (!channel) return;
    channel.sources.add(source);
    source.onended = () => channel.sources.delete(source);
  }

  function playBirdCall() {
    const channel = ambienceChannels.get("birds");
    if (!soundEnabled || !channel) return;

    const now = audioContext.currentTime + 0.02;
    const baseFrequency = 1800 + Math.random() * 900;
    const panner = typeof audioContext.createStereoPanner === "function" ? audioContext.createStereoPanner() : null;
    if (panner) {
      panner.pan.value = Math.random() * 1.4 - 0.7;
      panner.connect(channel.output);
    }

    const notes = 2 + Math.floor(Math.random() * 2);
    for (let index = 0; index < notes; index += 1) {
      const startAt = now + index * 0.2;
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const frequency = baseFrequency * (1 + index * 0.06);
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, startAt);
      oscillator.frequency.exponentialRampToValueAtTime(frequency * 1.24, startAt + 0.055);
      oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.88, startAt + 0.17);
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.055, startAt + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.18);
      oscillator.connect(gain).connect(panner || channel.output);
      trackAmbientSource("birds", oscillator);
      oscillator.start(startAt);
      oscillator.stop(startAt + 0.2);
    }
  }

  function scheduleBirds(delay = 6500 + Math.random() * 6500) {
    window.clearTimeout(birdTimer);
    if (!soundEnabled || !ambienceSettings.birds) return;
    birdTimer = window.setTimeout(() => {
      playBirdCall();
      scheduleBirds();
    }, delay);
  }

  function startAmbientChannel(name) {
    if (!soundEnabled || !ambienceSettings[name] || !audioContext || ambienceChannels.has(name)) return;

    const now = audioContext.currentTime;
    const output = audioContext.createGain();
    output.gain.setValueAtTime(0, now);
    output.connect(masterGain);
    ambienceChannels.set(name, { output, sources: new Set() });

    if (name === "birds") {
      output.gain.linearRampToValueAtTime(1, now + 0.3);
      scheduleBirds(1400 + Math.random() * 1800);
      return;
    }

    const noise = audioContext.createBufferSource();
    const highPass = audioContext.createBiquadFilter();
    const lowPass = audioContext.createBiquadFilter();
    const breeze = audioContext.createOscillator();
    const breezeDepth = audioContext.createGain();
    const isWind = name === "wind";
    const level = isWind ? 0.17 : 0.13;

    noise.buffer = createNoiseBuffer(4, isWind);
    noise.loop = true;
    highPass.type = "highpass";
    highPass.frequency.value = isWind ? 75 : 340;
    lowPass.type = "lowpass";
    lowPass.frequency.value = isWind ? 760 : 3200;
    lowPass.Q.value = 0.45;
    noise.connect(highPass).connect(lowPass).connect(output);

    breeze.type = "sine";
    breeze.frequency.value = isWind ? 0.075 : 0.18;
    breezeDepth.gain.value = isWind ? 0.035 : 0.022;
    breeze.connect(breezeDepth).connect(output.gain);

    output.gain.linearRampToValueAtTime(level, now + 1.2);
    trackAmbientSource(name, noise);
    trackAmbientSource(name, breeze);
    noise.start(now);
    breeze.start(now + 0.8);
  }

  function stopAmbientChannel(name, immediate = false) {
    if (name === "birds") window.clearTimeout(birdTimer);
    const channel = ambienceChannels.get(name);
    if (!channel) return;

    ambienceChannels.delete(name);
    const now = audioContext.currentTime;
    const stopAt = now + (immediate ? 0 : 0.18);
    channel.output.gain.cancelScheduledValues(now);
    channel.output.gain.setValueAtTime(immediate ? 0 : channel.output.gain.value, now);
    if (!immediate) channel.output.gain.linearRampToValueAtTime(0, stopAt);
    channel.sources.forEach((source) => {
      try {
        source.stop(stopAt);
      } catch {
        // A completed bird note needs no further cleanup.
      }
    });
    window.setTimeout(() => channel.output.disconnect(), immediate ? 0 : 250);
  }

  function startSoundscape() {
    Object.keys(ambienceSettings).forEach((name) => startAmbientChannel(name));
  }

  function stopSoundscape() {
    Object.keys(ambienceSettings).forEach((name) => stopAmbientChannel(name, true));
  }

  function updateAmbienceStatus() {
    if (!soundEnabled) {
      ambienceStatus.textContent = "声音尚未开启，点选声音或远钟即可听见。";
      return;
    }

    const selected = Object.keys(ambienceSettings).filter((name) => ambienceSettings[name]).map((name) => ambienceNames[name]);
    ambienceStatus.textContent = selected.length ? `${selected.join("、")}，正在山间回响。` : "环境声已关闭，仍可敲一声远钟。";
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

    if (enabled) startSoundscape();
    else stopSoundscape();
    updateAmbienceStatus();

    if (announce) showToast(enabled ? "声音已开启，松风与溪水渐起。" : "已回到静音。 ");
    return true;
  }

  soundToggle.addEventListener("click", () => setSound(!soundEnabled));

  $$('[data-ambience]').forEach((button) => {
    button.addEventListener("click", () => {
      const name = button.dataset.ambience;
      const enabled = !ambienceSettings[name];
      if (enabled && !soundEnabled && !setSound(true, false)) return;

      ambienceSettings[name] = enabled;
      button.setAttribute("aria-pressed", String(enabled));
      button.setAttribute("aria-label", `${enabled ? "关闭" : "开启"}${ambienceNames[name]}`);
      if (enabled) startAmbientChannel(name);
      else stopAmbientChannel(name);
      updateAmbienceStatus();
      showToast(`${ambienceNames[name]}已${enabled ? "开启" : "关闭"}。`);
    });
  });

  function playDistantBell() {
    if (!soundEnabled && !setSound(true, false)) return false;
    if (!audioContext || !masterGain) return false;

    const now = audioContext.currentTime;
    const fundamental = 146.83;
    const partials = [
      { ratio: 1, level: 0.22, duration: 5.8 },
      { ratio: 2.01, level: 0.12, duration: 4.9 },
      { ratio: 2.73, level: 0.07, duration: 3.8 },
      { ratio: 3.91, level: 0.035, duration: 2.8 },
      { ratio: 5.12, level: 0.018, duration: 1.8 },
    ];

    partials.forEach(({ ratio, level, duration }) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = fundamental * ratio;
      oscillator.detune.value = Math.random() * 1.2 - 0.6;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(level, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      oscillator.connect(gain).connect(masterGain);
      oscillator.start(now);
      oscillator.stop(now + duration + 0.02);
    });
    return true;
  }

  templeBell.addEventListener("click", () => {
    if (!playDistantBell()) return;
    window.clearTimeout(bellTimer);
    templeBell.disabled = true;
    templeBell.classList.remove("is-ringing");
    void templeBell.offsetWidth;
    templeBell.classList.add("is-ringing");
    ambienceStatus.textContent = "远钟一声，余音慢慢散入山林。";
    bellTimer = window.setTimeout(() => {
      templeBell.disabled = false;
      templeBell.classList.remove("is-ringing");
      updateAmbienceStatus();
    }, 1400);
  });

  const arrivalStages = {
    path: { step: "入山", copy: "沿着石径，把喧嚣留在身后。" },
    hall: { step: "入室", copy: "跨过木门，灯火与松风都在。" },
    seated: { step: "入座", copy: "放松肩膀，安然坐在当下。" },
  };

  function setArrivalStage(name) {
    arrival.dataset.stage = name;
    arrivalStep.textContent = arrivalStages[name].step;
    arrivalCopy.textContent = arrivalStages[name].copy;
  }

  function beginArrival() {
    if (arrivalActive) return;
    if (reducedMotion.matches) {
      openDialog("meditation-dialog");
      return;
    }

    arrivalActive = true;
    enterButton.disabled = true;
    setArrivalStage("path");
    temple.classList.add("is-entering");
    arrival.classList.add("is-active");

    window.setTimeout(() => setArrivalStage("hall"), 900);
    window.setTimeout(() => setArrivalStage("seated"), 1900);
    window.setTimeout(() => {
      if (soundEnabled) playDistantBell();
      openDialog("meditation-dialog");
      arrival.classList.remove("is-active");
      temple.classList.remove("is-entering");
      enterButton.disabled = false;
      arrivalActive = false;
      window.setTimeout(() => {
        if (!arrivalActive) setArrivalStage("path");
      }, 650);
    }, 3000);
  }

  enterButton.addEventListener("click", beginArrival);

  function playWoodenFish() {
    if (!soundEnabled && !setSound(true, false)) return;
    if (!audioContext || !masterGain) return;

    const now = audioContext.currentTime;
    const strikeLength = Math.ceil(audioContext.sampleRate * 0.075);
    const strikeBuffer = audioContext.createBuffer(1, strikeLength, audioContext.sampleRate);
    const strikeData = strikeBuffer.getChannelData(0);

    for (let index = 0; index < strikeLength; index += 1) {
      const decay = 1 - index / strikeLength;
      strikeData[index] = (Math.random() * 2 - 1) * decay * decay;
    }

    const strike = audioContext.createBufferSource();
    const strikeFilter = audioContext.createBiquadFilter();
    const strikeGain = audioContext.createGain();
    strike.buffer = strikeBuffer;
    strikeFilter.type = "bandpass";
    strikeFilter.frequency.value = 1450;
    strikeFilter.Q.value = 0.75;
    strikeGain.gain.setValueAtTime(0.65, now);
    strikeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    strike.connect(strikeFilter).connect(strikeGain).connect(masterGain);
    strike.start(now);

    const resonances = [
      { frequency: 510, endFrequency: 430, level: 0.7, duration: 0.22, type: "triangle" },
      { frequency: 825, endFrequency: 720, level: 0.34, duration: 0.15, type: "sine" },
      { frequency: 1320, endFrequency: 1100, level: 0.14, duration: 0.09, type: "sine" },
    ];

    resonances.forEach(({ frequency, endFrequency, level, duration, type }) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, now);
      oscillator.frequency.exponentialRampToValueAtTime(endFrequency, now + duration);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(level, now + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      oscillator.connect(gain).connect(masterGain);
      oscillator.start(now);
      oscillator.stop(now + duration + 0.01);
    });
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
    const elapsed = meditationDuration - meditationRemaining;

    if (meditationRemaining === 0) {
      breathPhase.textContent = "这一刻，已足够。";
      meditationGuide.textContent = "带着这份安静，慢慢回到当下。";
      return;
    }

    if (elapsed < 4) {
      breathVisual.dataset.phase = "inhale";
      breathPhase.textContent = "缓缓吸气";
      meditationGuide.textContent = "让光圈展开，也让身体慢慢放松。";
    } else if (elapsed < 6) {
      breathVisual.dataset.phase = "hold";
      breathPhase.textContent = "轻轻停驻";
      meditationGuide.textContent = "不必用力，只是安静地停在这里。";
    } else {
      breathVisual.dataset.phase = "exhale";
      breathPhase.textContent = "慢慢呼气";
      meditationGuide.textContent = "把紧绷与杂念，随呼吸轻轻放下。";
    }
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
      meditationStart.textContent = "再静坐 15 秒";
    }
  }

  function startMeditation() {
    if (meditationTimer) {
      pauseMeditation();
      return;
    }

    if (meditationRemaining === 0) meditationRemaining = meditationDuration;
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
    meditationRemaining = meditationDuration;
    breathVisual.classList.remove("is-active", "is-paused");
    breathVisual.dataset.phase = "ready";
    breathPhase.textContent = "准备好了吗？";
    breathCount.textContent = "0:15";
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
    const angle = index * (360 / 108);
    bead.className = "bead";
    bead.style.setProperty("--angle", `${angle}deg`);
    bead.style.setProperty("--counter-angle", `${-angle}deg`);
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

  function playBeadFeedback() {
    if (window.matchMedia("(pointer: coarse)").matches && navigator.vibrate) {
      navigator.vibrate(6);
    }
    if (!soundEnabled || !audioContext || !masterGain) return;

    const now = audioContext.currentTime;
    const tick = audioContext.createOscillator();
    const tickGain = audioContext.createGain();
    tick.type = "triangle";
    tick.frequency.setValueAtTime(920, now);
    tick.frequency.exponentialRampToValueAtTime(610, now + 0.045);
    tickGain.gain.setValueAtTime(0.09, now);
    tickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    tick.connect(tickGain).connect(masterGain);
    tick.start(now);
    tick.stop(now + 0.06);
  }

  function advanceBead(allowRestart = true) {
    if (beadTotal === 108) {
      if (!allowRestart) return false;
      beadTotal = 0;
    }

    beadTotal += 1;
    saveBeadTotal();
    renderBeads();
    playBeadFeedback();
    if (beadTotal === 108) showToast("一百零八粒，一轮圆满。");
    return true;
  }

  beadNext.addEventListener("click", () => advanceBead());

  let beadDrag;

  function getBeadAngle(event) {
    const bounds = beadsPractice.getBoundingClientRect();
    return Math.atan2(event.clientY - bounds.top - bounds.height / 2, event.clientX - bounds.left - bounds.width / 2) * (180 / Math.PI);
  }

  beadsPractice.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    beadDrag = { pointerId: event.pointerId, lastAngle: getBeadAngle(event), distance: 0 };
    beadsPractice.setPointerCapture(event.pointerId);
    beadsPractice.classList.add("is-dragging");
  });

  beadsPractice.addEventListener("pointermove", (event) => {
    if (!beadDrag || beadDrag.pointerId !== event.pointerId) return;

    const angle = getBeadAngle(event);
    let delta = angle - beadDrag.lastAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    beadDrag.lastAngle = angle;
    beadDrag.distance += Math.abs(delta);

    const steps = Math.floor(beadDrag.distance / 8);
    if (steps > 0) {
      for (let index = 0; index < steps; index += 1) {
        if (!advanceBead(false)) break;
      }
      beadDrag.distance %= 8;
    }
  });

  function stopBeadDrag(event) {
    if (!beadDrag || beadDrag.pointerId !== event.pointerId) return;
    if (beadsPractice.hasPointerCapture(event.pointerId)) beadsPractice.releasePointerCapture(event.pointerId);
    beadDrag = undefined;
    beadsPractice.classList.remove("is-dragging");
  }

  beadsPractice.addEventListener("pointerup", stopBeadDrag);
  beadsPractice.addEventListener("pointercancel", stopBeadDrag);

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
