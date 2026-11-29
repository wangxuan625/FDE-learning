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
  const meditationTitle = $("#meditation-title");
  const meditationDeity = $("#meditation-deity");
  const meditationDeityImage = $("#meditation-deity-image");
  const meditationDeityName = $("#meditation-deity-name");
  const meditationDeityTemple = $("#meditation-deity-temple");
  const wishDialog = $("#wish-dialog");
  const wishSelectStep = $("#wish-select-step");
  const deityGrid = $("#deity-grid");
  const wishForm = $("#wish-form");
  const wishSelectedImage = $("#wish-selected-image");
  const wishSelectedTemple = $("#wish-selected-temple");
  const wishSelectedName = $("#wish-selected-name");
  const wishSelectedDescription = $("#wish-selected-description");
  const wishVow = $("#wish-vow");
  const wishStory = $("#wish-story");
  const wishPrompts = $("#wish-prompts");
  const wishText = $("#wish-text");
  const wishResult = $("#wish-result");
  const wishResultTitle = $("#wish-result-title");
  const wishBlessing = $("#wish-blessing");
  const fortuneCylinder = $("#fortune-cylinder");
  const drawnLot = $("#drawn-lot");
  const lotGrade = $("#lot-grade");
  const lotTitle = $("#lot-title");
  const lotPoem = $("#lot-poem");
  const lotReading = $("#lot-reading");
  const drawLot = $("#draw-lot");
  const monkTemplate = $("#monk-template");
  const bowDialog = $("#bow-dialog");
  const bowStage = $("#bow-stage");
  const bowCaption = $("#bow-caption");
  const bowStart = $("#bow-start");
  const bowCount = $("#bow-count");
  const bowSteps = $$('[data-bow-step]');
  const meditationStage = $("#meditation-stage");
  const monkCaption = $("#monk-caption");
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
  let selectedDeity;
  let lotTimer;
  let monkTimers = [];
  let bowTimers = [];
  let bowTotal = 0;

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
    if (id === "meditation-dialog") beginMonkArrival();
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

  function beginArrival(deity = null) {
    if (arrivalActive) return;
    if (reducedMotion.matches) {
      if (deity) prepareDeityMeditation(deity);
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
      if (deity) prepareDeityMeditation(deity);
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

  enterButton.addEventListener("click", () => beginArrival());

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
    if (type !== "greet") return;
    window.clearTimeout(gestureTimer);
    gestureText.textContent = "合十，愿此刻心无挂碍。";
    gestureFeedback.classList.add("is-visible");
    button.classList.add("is-active");

    gestureTimer = window.setTimeout(() => {
      gestureFeedback.classList.remove("is-visible");
      button.classList.remove("is-active");
    }, 1500);
  }

  $$('[data-gesture]').forEach((button) => {
    button.addEventListener("click", () => practiceGesture(button.dataset.gesture, button));
  });

  function setBowPhase(phase, caption, activeIndex = -1) {
    bowStage.dataset.phase = phase;
    bowCaption.textContent = caption;
    bowSteps.forEach((step, index) => {
      step.classList.toggle("is-active", index === activeIndex);
      step.classList.toggle("is-done", phase === "complete" || index < activeIndex);
    });
  }

  function resetBow() {
    bowTimers.forEach((timer) => window.clearTimeout(timer));
    bowTimers = [];
    bowStart.disabled = false;
    bowStart.textContent = "开始礼拜";
    setBowPhase("ready", "端身正立，准备合掌。");
  }

  function finishBow() {
    bowTotal += 1;
    bowCount.textContent = String(bowTotal);
    setBowPhase("complete", "一礼已毕，愿带着善念缓缓前行。", 3);
    bowStart.disabled = false;
    bowStart.textContent = "再礼一次";
    if (soundEnabled) playDistantBell();
  }

  function startBow() {
    bowTimers.forEach((timer) => window.clearTimeout(timer));
    bowStart.disabled = true;
    bowStart.textContent = "礼拜中";
    setBowPhase("palms", "合掌，收摄身心。", 0);

    if (reducedMotion.matches) {
      finishBow();
      return;
    }

    bowTimers = [
      window.setTimeout(() => setBowPhase("bowing", "缓缓俯身，把纷扰与执着放下。", 1), 1200),
      window.setTimeout(() => setBowPhase("rising", "慢慢起身，带着清明与善念前行。", 2), 2800),
      window.setTimeout(finishBow, 4000),
    ];
  }

  bowStart.addEventListener("click", startBow);
  bowDialog.addEventListener("close", resetBow);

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
    monkCaption.textContent = "暂且停下，听一听殿外的松风。";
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
      monkCaption.textContent = "这一刻已足够，小和尚仍陪你安静坐着。";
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
    meditationStage.dataset.phase = "meditating";
    monkCaption.textContent = "小和尚陪你打坐，让呼吸自然起伏。";
    meditationStart.textContent = "暂停片刻";
    renderMeditation();
    meditationTimer = window.setInterval(tickMeditation, 250);
  }

  function templeImage(prompt) {
    return `https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=${encodeURIComponent(prompt)}&image_size=portrait_4_3`;
  }

  const statueArtDirection = "respectful stylized traditional Chinese temple statue illustration, muted mineral pigments and hand-painted gongbi texture, serene full figure centered in a shadowy wooden shrine, warm candlelight and subtle aged gold halo, deep forest green and aged ivory palette, no worshippers, no words, no logos";
  const deities = [
    {
      id: "shakyamuni",
      name: "释迦牟尼佛",
      temple: "江南禅院 · 大雄宝殿",
      dedication: "平安 · 清净 · 善念",
      description: "以清净与觉察为愿，祈平安，也练习把纷扰轻轻放下。",
      blessing: "愿你所念之人平安，也愿你在纷扰里保有一颗清明、柔软的心。",
      image: templeImage(`${statueArtDirection}, Shakyamuni Buddha seated in meditation mudra, simple ochre kasaya, tranquil Jiangnan Chinese wooden main hall, restrained elegant composition`),
      wishCopy: "愿我以清明心看待得失，以慈悲心善待自己与他人；所求平安，从当下的一念善意开始。",
      story: "释迦牟尼佛原名乔达摩·悉达多，是佛教创始人，在菩提树下证悟后教导众生认识苦与放下执著。中国寺院的大雄宝殿常以他为主尊；在佛前祈平安，也是在提醒自己保持觉察、广行善念。",
      intentions: [
        { label: "家人平安", text: "愿我所念之人平安顺遂，愿我以清明之心面对生活。" },
        { label: "内心安定", text: "愿我少一点焦虑，多一点觉察，安然做好眼前的事。" },
        { label: "常存善念", text: "愿我言语温和、行事正直，给自己和他人留一份善意。" },
      ],
    },
    {
      id: "medicine",
      name: "药师佛",
      temple: "东方药师殿 · 青瓦灯影",
      dedication: "健康 · 安康 · 疗愈",
      description: "祈身心安康；诚心之外，也记得休息、求医与照顾自己。",
      blessing: "愿身有所养、心有所安；愿你在需要时接受照料，也有力量照顾自己。",
      image: templeImage(`${statueArtDirection}, Medicine Buddha Bhaisajyaguru seated with a small medicine bowl, muted lapis blue robe, Chinese Medicine Buddha hall with subtle blue glazed tile accents`),
      wishCopy: "愿我珍惜身体、安顿情绪，疲惫时允许自己休息，需要时坦然求助；也愿所念之人得到温柔而妥善的照料。",
      story: "药师佛是东方净琉璃世界教主，经典记载其十二大愿中多次关注众生疾苦与安顿。民间常以‘消灾延寿药师佛’称之；祈愿安康的同时，也应珍视休息、照料与专业医治。",
      intentions: [
        { label: "身心安康", text: "愿我照顾好自己的身体与情绪，累了就休息，需要帮助时坦然求助。" },
        { label: "安心疗愈", text: "愿我安心休养，认真遵从专业医嘱，一步一步恢复力量。" },
        { label: "家人健康", text: "愿家人饮食有节、起居有常，也愿我多些耐心陪伴与照料。" },
      ],
    },
    {
      id: "wenchang",
      name: "文昌帝君",
      temple: "川东文昌宫 · 书香木阁",
      dedication: "学业 · 文思 · 仕途",
      description: "传统文运与禄籍之神；求学业仕途，也不忘勤勉与正道。",
      blessing: "愿你文思清明、步履端正；所求之进阶，都以勤勉与善意铺路。",
      image: templeImage(`${statueArtDirection}, Wenchang Dijun Daoist deity of literature seated in scholarly robes and traditional official headdress, holding an unmarked scroll, Sichuan Wenchang palace inspired wooden shrine, books and brush rest`),
      wishCopy: "愿我以勤学积累才学，以正念面对进退；考试时从容，求职时坚定，有所成就之后仍不失谦逊与担当。",
      story: "文昌信仰与四川梓潼地方信仰相融合，后来被赋予掌管文运、禄籍的意义，深受古代读书人和士人敬奉。民间常将文昌与文曲相联，但文昌帝君并不等同于一颗星宿；求文运也包含勤学、修身与担当。",
      intentions: [
        { label: "考试从容", text: "愿我复习有方、临考从容，把长久积累安稳地发挥出来。" },
        { label: "学业精进", text: "愿我保持好奇与专注，日日有所学，步步有所进。" },
        { label: "仕途正念", text: "愿我在事业与仕途中守住正直，以能力和担当迎接新的机会。" },
      ],
    },
    {
      id: "songzi",
      name: "送子观音",
      temple: "海岛观音院 · 潮音薄雾",
      dedication: "子嗣 · 家庭 · 慈护",
      description: "观世音菩萨在民间信仰中的慈护形象，寄托对家庭与新生命的期盼。",
      blessing: "愿你被温柔照拂，也愿家中的每一份等待都被理解与珍惜。",
      image: templeImage(`${statueArtDirection}, Songzi Guanyin compassionate white-robed Bodhisattva holding a small swaddled infant, Zhoushan island Guanyin shrine inspired by soft sea mist, gentle and dignified`),
      wishCopy: "愿每一份对新生命的期盼都被温柔理解，愿家人彼此扶持、共同承担；无论愿望何时实现，都先照顾好眼前的自己。",
      story: "送子观音是观音信仰在中国民间发展过程中形成的形象，常作白衣、怀抱婴孩之姿，寄托家庭对新生命的期待。它体现了中国化的慈悲与慈护观念；愿望之外，也提醒家人彼此支持、尊重科学与专业照护。",
      intentions: [
        { label: "家庭圆满", text: "愿家中多些理解与陪伴，每一份期盼都被温柔接住。" },
        { label: "慈护新生命", text: "愿新生命得到妥善照护，也愿家人彼此支持、共同承担。" },
        { label: "温柔以待", text: "愿我在等待中照顾好自己，不焦躁，也不孤单。" },
      ],
    },
    {
      id: "yuelao",
      name: "月下老人",
      temple: "江南月老祠 · 红线小院",
      dedication: "姻缘 · 和合 · 良缘",
      description: "民间姻缘之神，以红线寓缘；祈良缘，也学习真诚与尊重。",
      blessing: "愿你遇见真诚相待的人，也先成为懂得珍惜、懂得表达的自己。",
      image: templeImage(`${statueArtDirection}, Yue Lao elderly Chinese folk deity with long white beard, holding a red thread spool and blank matchmaker record book, Jiangnan matchmaker shrine with subtle hanging red cords`),
      wishCopy: "愿我以真诚遇见真诚，以尊重回应缘分；若良缘未至，先成为懂得珍惜、能够表达，也尊重彼此边界的人。",
      story: "月下老人的形象可追溯至唐代传奇《定婚店》：老人月下翻阅婚书，以赤绳系住未来夫妻之足。后世因此奉他为姻缘之神。红线象征相逢，而真正长久的关系仍来自真诚、尊重与共同经营。",
      intentions: [
        { label: "良缘相逢", text: "愿我遇见真诚、尊重且愿意共同成长的人，也勇敢表达自己。" },
        { label: "彼此坦诚", text: "愿我在关系里坦诚沟通，既有亲密，也保留彼此的边界。" },
        { label: "珍惜眼前人", text: "愿我珍惜眼前缘分，用心倾听，以行动回应所爱之人。" },
      ],
    },
    {
      id: "caishen",
      name: "财神赵公明",
      temple: "北方财神殿 · 朱漆金瓦",
      dedication: "财禄 · 事业 · 守信",
      description: "道教财神之一；求财禄事业，也取守信、勤勉、取之有道之意。",
      blessing: "愿你所劳有所得、所取皆正道；日子丰盈，心中也常有余裕。",
      image: templeImage(`${statueArtDirection}, Zhaogongming martial Daoist wealth deity in traditional armor and official crown, holding a gold ingot and iron whip, black tiger resting beside him, northern Chinese wealth deity hall with vermilion wood`),
      wishCopy: "愿我以勤勉换取收获，以守信立足于世；所求皆循正道，所得懂得节制，让生活的丰盈也成为帮助他人的余裕。",
      story: "赵公明在道教与民间信仰中被奉为玄坛真君，也是广为人知的财神之一。常见造像为戎装、执铁鞭，并有黑虎相随。传统供奉不仅祈求财禄，也重视守信、勤勉与取之有道，所谓正财不离正道。",
      intentions: [
        { label: "事业稳健", text: "愿我提升能力、认真做事，以可靠与担当迎接事业机会。" },
        { label: "财禄有道", text: "愿我勤勉守信、取之有道，理性安排收支，让生活渐渐丰盈。" },
        { label: "求职顺遂", text: "愿我准备充分、表达从容，找到能发挥所长并持续成长的位置。" },
      ],
    },
  ];

  function finishMonkArrival() {
    meditationStage.dataset.phase = "meditating";
    monkCaption.textContent = "小和尚已入座，安住当下，轻轻呼吸。";
    meditationStart.disabled = false;
    meditationStart.textContent = "开始静坐";
  }

  function beginMonkArrival() {
    monkTimers.forEach((timer) => window.clearTimeout(timer));
    meditationStart.disabled = true;
    meditationStart.textContent = "小和尚正在入座";

    if (reducedMotion.matches) {
      finishMonkArrival();
      return;
    }

    meditationStage.dataset.phase = "walking";
    monkCaption.textContent = "小和尚沿木廊入殿，把脚步放轻。";
    monkTimers = [
      window.setTimeout(() => {
        meditationStage.dataset.phase = "turning";
        monkCaption.textContent = "来到蒲团前，转身，正一正衣襟。";
      }, 900),
      window.setTimeout(() => {
        meditationStage.dataset.phase = "seated";
        monkCaption.textContent = "缓缓落座，盘腿，安放双手。";
      }, 1300),
      window.setTimeout(finishMonkArrival, 2200),
    ];
  }

  function resetMeditation() {
    window.clearInterval(meditationTimer);
    monkTimers.forEach((timer) => window.clearTimeout(timer));
    monkTimers = [];
    meditationTimer = undefined;
    meditationRemaining = meditationDuration;
    breathVisual.classList.remove("is-active", "is-paused");
    breathVisual.dataset.phase = "ready";
    breathPhase.textContent = "准备好了吗？";
    breathCount.textContent = "0:15";
    meditationGuide.textContent = "等小和尚落座后，跟随光圈呼吸。";
    meditationStart.disabled = true;
    meditationStart.textContent = "等待小和尚入座";
    meditationTitle.textContent = "把 15 秒，留给自己";
    meditationDialog.classList.remove("has-deity");
    meditationStage.dataset.phase = "empty";
    monkCaption.textContent = "殿门已开，静候小和尚入座。";
    const defaultDeity = deities[0];
    meditationDeityImage.src = defaultDeity.image;
    meditationDeityImage.alt = `${defaultDeity.name}造像插画`;
    meditationDeityName.textContent = defaultDeity.name;
    meditationDeityTemple.textContent = defaultDeity.temple;
    meditationDeity.hidden = false;
  }

  function prepareDeityMeditation(deity) {
    resetMeditation();
    meditationDialog.classList.add("has-deity");
    meditationTitle.textContent = `在${deity.name}前，安坐片刻`;
    meditationDeityImage.src = deity.image;
    meditationDeityImage.alt = `${deity.name}造像插画`;
    meditationDeityName.textContent = deity.name;
    meditationDeityTemple.textContent = deity.temple;
    meditationDeity.hidden = false;
    meditationGuide.textContent = "面向造像，放下所求，只安静留住这一口呼吸。";
  }

  meditationStart.addEventListener("click", startMeditation);
  meditationDialog.addEventListener("close", resetMeditation);

  const lots = [
    { grade: "上吉", title: "云开见山", poem: "云开山色静，\n心定路自明。", reading: "先让心静下来，再处理眼前最清楚的一件小事。答案未必遥远，可能就在安定之后。" },
    { grade: "中吉", title: "水到渠成", poem: "泉流不争先，\n日久自成川。", reading: "不必与他人争快。把该做的准备做好，持续而稳定的行动，比一时用力更可靠。" },
    { grade: "小吉", title: "灯下勤耕", poem: "一盏灯下影，\n勤勉换天明。", reading: "这一签提醒你回到学习与行动。少一点揣测结果，多一点真实投入，心愿才有落脚的土壤。" },
    { grade: "中平", title: "且慢行", poem: "山深宜缓步，\n心静见归途。", reading: "眼下适合观察，不适合仓促决定。先补足信息、照顾身体，再选择下一步。" },
    { grade: "上吉", title: "竹报平安", poem: "翠竹承清露，\n平安置日常。", reading: "把关心化为一次问候、一顿家常饭或一段陪伴。平安不只在祝愿里，也在日常照料里。" },
    { grade: "中吉", title: "花开有序", poem: "花开须待暖，\n好事亦循时。", reading: "每个人都有自己的时节。等待不是停住，可以继续生长，也可以允许自己暂时休息。" },
    { grade: "小吉", title: "清风徐来", poem: "清风穿竹径，\n一念一身轻。", reading: "放下一件并不属于你的负担。分清自己能做什么、不能控制什么，心里便会多一处空地。" },
    { grade: "中平", title: "守拙养气", poem: "守拙非停滞，\n蓄势待春雷。", reading: "暂时收敛锋芒，不代表放弃。整理资源、练好基本功，等条件成熟时再有分寸地行动。" },
  ];

  function renderDeityCards() {
    deities.forEach((deity) => {
      const card = document.createElement("button");
      card.className = "deity-card";
      card.type = "button";
      card.setAttribute("aria-label", `向${deity.name}许愿，${deity.dedication}`);
      card.innerHTML = `
        <span class="deity-card__scene">
          <img src="${deity.image}" alt="${deity.name}造像插画" loading="lazy">
          <span class="deity-card__temple">${deity.temple}</span>
        </span>
        <span class="deity-card__copy"><strong>${deity.name}</strong><small>${deity.dedication}</small><em class="deity-card__story">背景故事与许愿文 →</em></span>
      `;
      card.addEventListener("click", () => selectDeity(deity));
      deityGrid.appendChild(card);
    });
  }

  function selectDeity(deity) {
    selectedDeity = deity;
    wishSelectedImage.src = deity.image;
    wishSelectedImage.alt = `${deity.name}造像插画`;
    wishSelectedTemple.textContent = deity.temple;
    wishSelectedName.textContent = deity.name;
    wishSelectedDescription.textContent = deity.description;
    wishVow.textContent = `许愿文｜${deity.wishCopy}`;
    wishStory.textContent = deity.story;
    wishPrompts.replaceChildren();

    deity.intentions.forEach((intention) => {
      const button = document.createElement("button");
      button.className = "wish-prompt";
      button.type = "button";
      button.textContent = intention.label;
      button.addEventListener("click", () => {
        wishText.value = intention.text;
        wishText.focus();
      });
      wishPrompts.appendChild(button);
    });

    wishSelectStep.hidden = true;
    wishResult.hidden = true;
    wishForm.hidden = false;
    wishText.value = "";
    window.requestAnimationFrame(() => wishText.focus());
  }

  function resetWish() {
    window.clearTimeout(lotTimer);
    selectedDeity = undefined;
    wishForm.reset();
    wishForm.hidden = true;
    wishResult.hidden = true;
    wishSelectStep.hidden = false;
    drawnLot.hidden = true;
    fortuneCylinder.classList.remove("is-shaking");
    fortuneCylinder.removeAttribute("aria-busy");
    drawLot.disabled = false;
    drawLot.textContent = "摇一支签";
  }

  $("#wish-back").addEventListener("click", () => {
    resetWish();
    deityGrid.querySelector("button")?.focus();
  });

  $("#wish-again").addEventListener("click", () => {
    resetWish();
    deityGrid.querySelector("button")?.focus();
  });

  wishDialog.addEventListener("close", resetWish);

  wishForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const intention = wishText.value.trim();
    if (!selectedDeity || !intention) {
      showToast("写下一句心愿，再轻轻安放。 ");
      wishText.focus();
      return;
    }

    wishResultTitle.textContent = `心愿已安放于${selectedDeity.name}前`;
    wishBlessing.textContent = selectedDeity.blessing;
    wishForm.hidden = true;
    wishResult.hidden = false;
    drawnLot.hidden = true;
    drawLot.disabled = false;
    drawLot.textContent = "摇一支签";
    if (soundEnabled) playDistantBell();
    drawLot.focus();
  });

  drawLot.addEventListener("click", () => {
    if (!selectedDeity || drawLot.disabled) return;
    drawLot.disabled = true;
    drawLot.textContent = "正在摇签";
    drawnLot.hidden = true;
    fortuneCylinder.setAttribute("aria-busy", "true");
    if (!reducedMotion.matches) fortuneCylinder.classList.add("is-shaking");

    window.clearTimeout(lotTimer);
    lotTimer = window.setTimeout(() => {
      const lot = lots[Math.floor(Math.random() * lots.length)];
      lotGrade.textContent = `${lot.grade} · 山隐心愿签`;
      lotTitle.textContent = lot.title;
      lotPoem.textContent = lot.poem;
      lotReading.textContent = lot.reading;
      fortuneCylinder.classList.remove("is-shaking");
      fortuneCylinder.removeAttribute("aria-busy");
      drawnLot.hidden = false;
      drawLot.textContent = "此愿已摇签";
      drawnLot.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "nearest" });
    }, reducedMotion.matches ? 0 : 1100);
  });

  $("#wish-meditate").addEventListener("click", () => {
    if (!selectedDeity) return;
    const deity = selectedDeity;
    wishDialog.close();
    beginArrival(deity);
  });

  const hallBackdrop = $(".arrival__hall").src;
  $("#bow-backdrop").src = hallBackdrop;
  $("#meditation-backdrop").src = hallBackdrop;
  $("#bow-deity-image").src = deities[0].image;
  $$('[data-monk]').forEach((mount) => mount.appendChild(monkTemplate.content.cloneNode(true)));
  renderDeityCards();
  resetMeditation();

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
      "2": () => openDialog("bow-dialog"),
      "3": () => openDialog("woodfish-dialog"),
      "4": () => openDialog("beads-dialog"),
      "5": () => openDialog("wish-dialog"),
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
