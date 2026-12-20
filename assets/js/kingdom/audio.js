/* AAWSHRIT: THE KINGDOM OF ASHES — sound.
   Every sound is synthesized here with the Web Audio API. Music is an original chiptune loop. */
(function () {
  const K = (window.KINGDOM = window.KINGDOM || {});
  const KEY = "kingdom-ashes-settings";
  const settings = Object.assign({ music: true, sfx: true, musicVol: 6, sfxVol: 8 }, (() => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } })());
  let ac = null, sfxBus = null, musicBus = null, musicTimer = null, musicNext = 0, musicStep = 0, track = null;

  function save() { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (e) {} }
  function unlock() {
    if (!ac) {
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        sfxBus = ac.createGain(); musicBus = ac.createGain();
        sfxBus.connect(ac.destination); musicBus.connect(ac.destination);
        applyVolumes();
      } catch (e) { return; }
    }
    if (ac.state === "suspended") ac.resume();
    if (settings.music && !musicTimer && track) startMusic();
  }
  function applyVolumes() {
    if (!ac) return;
    sfxBus.gain.value = settings.sfx ? settings.sfxVol / 10 * 0.7 : 0;
    musicBus.gain.value = settings.music ? settings.musicVol / 10 * 0.35 : 0;
  }

  /* ---------- primitives ---------- */
  function tone(f, dur, type = "square", vol = 0.3, slide = 0, delay = 0, bus) {
    if (!ac) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(25, f + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus || sfxBus); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol = 0.3, from = 900, to = 0, delay = 0) {
    if (!ac) return;
    const t = ac.currentTime + delay, n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = "bandpass"; f.frequency.setValueAtTime(from, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    f.Q.value = 0.8; g.gain.value = vol;
    src.buffer = buf; src.connect(f); f.connect(g); g.connect(sfxBus); src.start(t);
  }

  /* ---------- sound effects ---------- */
  const SFX = {
    jump: () => tone(300, 0.14, "square", 0.22, 340),
    land: () => { tone(110, 0.07, "triangle", 0.25, -30); noise(0.05, 0.12, 400); },
    step: () => noise(0.03, 0.05, 300),
    swordSwing: () => noise(0.14, 0.28, 2400, 800),
    hit: () => { noise(0.1, 0.3, 1400); tone(220, 0.08, "square", 0.2, -120); },
    hurt: () => { tone(180, 0.28, "sawtooth", 0.3, -120); noise(0.12, 0.2, 700); },
    death: () => [380, 320, 260, 200].forEach((f, i) => tone(f, 0.24, "sawtooth", 0.25, 0, i * 0.2)),
    // each monster has its own voice
    emberSlimeBloop: () => tone(520, 0.16, "sine", 0.25, -260),
    emberBatFlap: () => { noise(0.06, 0.18, 2200); noise(0.06, 0.18, 2200, 0, 0.12); },
    mosslingGrunt: () => { tone(120, 0.2, "square", 0.25, -40); noise(0.1, 0.12, 500); },
    monsterDeath: () => { tone(600, 0.2, "triangle", 0.25, -420); noise(0.12, 0.12, 1200); },
    // inhaling: a rising filtered whoosh that loops while the hero is pulling
    inhale: () => noise(0.35, 0.22, 300, 2400),
    chomp: () => { noise(0.05, 0.3, 500); tone(180, 0.06, "square", 0.2, -90, 0.04); },
    abilityGain: () => [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, 0.18, "triangle", 0.28, 0, i * 0.09)),
    fireShot: () => { tone(860, 0.16, "sawtooth", 0.16, -600); noise(0.16, 0.18, 1800, 500); },
    fireBurst: () => { noise(0.3, 0.35, 900, 200); tone(140, 0.3, "square", 0.2, -60); },
    iceShot: () => { tone(1500, 0.16, "sine", 0.18, -900); noise(0.1, 0.1, 4000); },
    iceFreeze: () => [1568, 1976, 2349].forEach((f, i) => tone(f, 0.1, "sine", 0.2, 0, i * 0.05)),
    thunderCrack: () => { noise(0.25, 0.4, 2600, 300); tone(90, 0.2, "square", 0.25, -40); },
    stoneSmash: () => { noise(0.35, 0.45, 180, 60); tone(70, 0.35, "square", 0.35, -30); },
    bossAppear: () => { tone(55, 1.2, "sawtooth", 0.3, 40); noise(1.1, 0.2, 200, 600); [330, 392, 494].forEach((f, i) => tone(f, 0.5, "triangle", 0.25, 0, 0.9 + i * 0.12)); },
    bossHit: () => { noise(0.2, 0.4, 500); tone(110, 0.22, "square", 0.3, -50); },
    bossDefeat: () => { noise(0.9, 0.5, 300, 60); [392, 523, 659, 784].forEach((f, i) => tone(f, 0.5, "triangle", 0.3, 0, 0.25 + i * 0.16)); },
    doorOpen: () => { noise(0.5, 0.18, 300, 900); [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.2, "triangle", 0.25, 0, 0.4 + i * 0.12)); },
    blip: () => tone(640, 0.045, "square", 0.14),
    select: () => tone(880, 0.06, "square", 0.16),
    confirm: () => [660, 880].forEach((f, i) => tone(f, 0.08, "square", 0.18, 0, i * 0.06)),
    click: () => tone(1200, 0.02, "square", 0.1),
    cancel: () => tone(330, 0.1, "square", 0.16, -120),
    levelComplete: () => [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.26, "square", 0.22, 0, i * 0.15)),
    dialogueTick: () => tone(1400 + Math.random() * 100, 0.012, "square", 0.04),
  };

  /* ---------- music: original chiptune loops ---------- */
  // each track is a list of notes: [midi, beats]; 0 = rest
  const TRACKS = {
    title: { bpm: 84, bass: [45, 45, 41, 43], lead: [69, 72, 74, 72, 69, 67, 64, 62, 64, 67, 69, 67, 65, 62, 60, 62] },
    forest: { bpm: 96, bass: [48, 48, 43, 45, 41, 41, 43, 43], lead: [72, 0, 74, 76, 74, 72, 69, 0, 67, 69, 72, 74, 76, 74, 72, 69, 71, 72, 74, 72, 69, 67, 69, 0] },
    boss: { bpm: 128, bass: [40, 40, 40, 41, 40, 40, 38, 39], lead: [64, 0, 67, 64, 63, 0, 64, 66, 68, 67, 66, 64, 63, 62, 64, 0] },
  };
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  function startMusic() {
    if (!ac || !track || !settings.music) return;
    const T = TRACKS[track]; if (!T) return;
    musicNext = ac.currentTime + 0.1; musicStep = 0;
    if (musicTimer) clearInterval(musicTimer);
    musicTimer = setInterval(() => {
      if (!settings.music || !ac) return;
      const beat = 60 / T.bpm / 2; // eighth notes
      while (musicNext < ac.currentTime + 0.4) {
        const i = musicStep;
        const m = T.lead[i % T.lead.length];
        if (m) tone(mtof(m), beat * 1.6, "triangle", 0.16, 0, musicNext - ac.currentTime, musicBus);
        if (i % 4 === 0) {
          const b = T.bass[(i / 4) % T.bass.length];
          tone(mtof(b), beat * 3.4, "sine", 0.22, 0, musicNext - ac.currentTime, musicBus);
        }
        if (i % 8 === 0) tone(mtof(T.lead[(i / 8) % T.lead.length] - 12), beat * 7, "sine", 0.06, 0, musicNext - ac.currentTime, musicBus);
        musicNext += beat; musicStep++;
      }
    }, 100);
  }
  function stopMusic() { if (musicTimer) clearInterval(musicTimer); musicTimer = null; }
  function playTrack(name) {
    if (track === name) return;
    track = name; stopMusic();
    if (ac && settings.music) startMusic();
  }

  /* ---------- settings ---------- */
  function setSetting(k, v) {
    settings[k] = v; save(); applyVolumes();
    if (k === "music") { if (v) { track && startMusic(); } else stopMusic(); }
  }

  K.audio = { unlock, sfx: (name) => { if (ac && SFX[name]) SFX[name](); }, playTrack, stopMusic, setSetting, settings, applyVolumes, get ready() { return !!ac; }, inhaleLoop: () => { noise(0.22, 0.12, 320, 1800); } };
  K.SFX = SFX;
  K.audioNames = Object.keys(SFX);
})();
