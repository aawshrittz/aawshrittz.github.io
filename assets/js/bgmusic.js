/* Background music for the Reze, Friends, Osaragi and Profile pages. One song at a time.
   Reze light: the Harvey mashup. Reze dark (Bomb Devil): Last Christmas.
   Osaragi light (sweet): Night Dancer. Osaragi dark (sharp): mk4.
   It stays quiet on the Music page and while the Music player is playing. */
(() => {
  if (window.top !== window) return;

  const TRACKS = {
    "reze-light": "assets/audio/harvey-mashup.mp3",
    "reze-dark": "assets/audio/last-christmas.mp3",
    "osaragi-light": "assets/audio/night-dancer.mp3",
    "osaragi-dark": "assets/audio/mk4.m4a",
  };
  // The Osaragi page has its own pin (body data-mode: cute = light, killer = dark).
  // Elsewhere the site theme decides (paper = light, night = dark).
  const trackFor = () => {
    if (document.body.dataset.mode) return TRACKS[document.body.dataset.mode === "killer" ? "osaragi-dark" : "osaragi-light"];
    return TRACKS[document.documentElement.dataset.theme === "night" ? "reze-dark" : "reze-light"];
  };
  let current = trackFor();
  const audio = new Audio(current);
  let away = document.querySelector('.pane[data-pane="music"]:not([hidden])') !== null; // on the Music page
  let musicOn = false;                                                                    // the Music player is playing
  audio.loop = true;
  audio.volume = 0.35;
  audio.preload = "auto";

  // A new page load starts the song again from zero, so remember where it was and pick up there.
  const RESUME_KEY = "bg-resume";
  const saveResume = () => {
    try {
      sessionStorage.setItem(RESUME_KEY, JSON.stringify({ src: current, t: audio.currentTime, playing: !audio.paused, at: Date.now() }));
    } catch {}
  };
  try {
    const r = JSON.parse(sessionStorage.getItem(RESUME_KEY) || "null");
    if (r && r.src === current && Date.now() - r.at < 60000) {
      audio.addEventListener("loadedmetadata", () => { audio.currentTime = r.t || 0; }, { once: true });
      if (r.playing) audio.addEventListener("canplay", () => { if (audio.paused) start(); }, { once: true });
    }
  } catch {}
  addEventListener("pagehide", saveResume);
  document.addEventListener("visibilitychange", () => { if (document.hidden) saveResume(); });

  const KEY = "bg-muted";
  const get = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };
  const set = v => { try { localStorage.setItem(KEY, v ? "1" : "0"); } catch {} };
  let muted = get();

  const style = document.createElement("style");
  style.textContent = `
    .bg-music { position: fixed; left: 12px; bottom: 12px; z-index: 65; font: 700 12px/1 var(--f-body, system-ui), sans-serif;
      color: var(--paper, #fff); background: var(--ink, #121014); border: 2px solid var(--ink, #121014);
      border-radius: 999px; padding: 7px 12px; cursor: pointer; box-shadow: 3px 3px 0 var(--red, #e4002b); }
    .bg-music:active { transform: translate(2px, 2px); box-shadow: none; }
    .bg-music.is-tucked { opacity: 0; pointer-events: none; }`;
  document.head.append(style);

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "bg-music";
  let blocked = false; // the browser refused to start the song
  const label = () => {
    btn.textContent = muted ? "♪ music off" : blocked ? "♪ tap to start" : "♪ music on";
    btn.setAttribute("aria-pressed", String(!muted));
  };
  label();
  document.body.append(btn);

  // On the Osaragi page the chat sits where this button floats, so hide it while the chat is on screen.
  const chatBox = document.querySelector(".chat-box");
  if (chatBox && "IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => btn.classList.toggle("is-tucked", entry.isIntersecting), { rootMargin: "0px 0px -10% 0px" })
      .observe(chatBox);
  }

  const wanted = () => !muted && !away && !musicOn;
  const start = () => {
    if (!wanted() || !audio.paused) return;
    audio.play().then(() => { blocked = false; label(); }).catch(() => { blocked = true; label(); });
  };
  audio.addEventListener("playing", () => { blocked = false; label(); });
  btn.addEventListener("click", () => {
    muted = !muted;
    set(muted);
    if (muted) audio.pause(); else start();
    label();
  });

  document.addEventListener("panechange", e => { away = e.detail === "music"; if (away) audio.pause(); else start(); });
  document.addEventListener("musicplaying", e => { musicOn = e.detail; if (musicOn) audio.pause(); else start(); });

  // The theme follows Reze: white Reze and the Bomb Devil have different songs.
  const sync = () => {
    const next = trackFor();
    if (next === current) return;
    current = next;
    audio.src = next;
    start();
  };
  document.addEventListener("themechange", sync);
  if (document.body) new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ["data-mode"] });

  // Phones only let audio start after a tap that counts as a click (pointerup, click, touchend), not a touch start.
  // Keep trying on each of those until the song is playing.
  ["pointerup", "click", "keydown", "touchend"].forEach(t => addEventListener(t, start, { passive: true }));
  start();
})();
