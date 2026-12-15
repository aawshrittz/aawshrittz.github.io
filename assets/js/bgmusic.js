/* Background music for the Chapters, Friends and Story pages.
   7pm to 8am: the Harvey mashup. The rest of the day: mk4.
   The Music page has its own player, so this does not run there (or in its layer). */
(() => {
  if (window.top !== window) return;

  const hour = new Date().getHours();
  const night = hour >= 19 || hour < 8;
  const audio = new Audio(night ? "assets/audio/harvey-mashup.mp3" : "assets/audio/mk4.m4a");
  audio.loop = true;
  audio.volume = 0.35;
  audio.preload = "auto";

  const KEY = "bg-muted";
  const get = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };
  const set = v => { try { localStorage.setItem(KEY, v ? "1" : "0"); } catch {} };
  let muted = get();

  const style = document.createElement("style");
  style.textContent = `
    .bg-music { position: fixed; left: 12px; bottom: 12px; z-index: 65; font: 700 12px/1 var(--f-body, system-ui), sans-serif;
      color: var(--paper, #fff); background: var(--ink, #121014); border: 2px solid var(--ink, #121014);
      border-radius: 999px; padding: 7px 12px; cursor: pointer; box-shadow: 3px 3px 0 var(--red, #e4002b); }
    .bg-music:active { transform: translate(2px, 2px); box-shadow: none; }`;
  document.head.append(style);

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "bg-music";
  const label = () => {
    btn.textContent = muted ? "♪ music off" : "♪ music on";
    btn.setAttribute("aria-pressed", String(!muted));
  };
  label();
  document.body.append(btn);

  const start = () => { if (!muted) audio.play().catch(() => {}); };
  btn.addEventListener("click", () => {
    muted = !muted;
    set(muted);
    if (muted) audio.pause(); else start();
    label();
  });

  // Browsers only let audio start after the visitor has touched the page, so wait for that.
  ["pointerdown", "keydown", "touchstart"].forEach(t => addEventListener(t, start, { once: true, passive: true }));
  start();
})();
