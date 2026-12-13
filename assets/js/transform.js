/* Night transformation and the pull cord (home page only).
   Which character shows is decided by CSS from data-theme, so the theme still
   works if anything here fails. This file only adds the night art and motion. */
(() => {
  /* To use your own night artwork, set a path here, e.g. "assets/img/night.png".
     Leave empty to use the built-in original character. */
  const NIGHT_IMAGE = "";

  const panel = document.querySelector(".panel--char");
  if (!panel) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* built only when needed, using the head from anime.js */
  const nightArt = () => {
    const h = window.Anime.head({ style: "long", hairTop: "#f4f6ff", hairEnd: "#8fb4e8", hairLine: "#4a5788", eye: "#ffbe3d", eyeDark: "#5a2606", eyeH: 16, mouth: "smirk", blush: true });
    const place = 'transform="translate(131 2) scale(.87)"';
    return `
  <svg class="noa" viewBox="0 0 517 862" role="img" aria-label="Noa, an original anime girl with long silver hair and an indigo jacket">
    <g ${place}>${h.back}</g>
    <g stroke="#1d1530" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
      <!-- legs, stockings, boots -->
      <path d="M214 490C204 570 214 640 222 668L218 790H244L254 668C258 620 262 560 262 500Z" fill="#ffe6d6"/>
      <path d="M262 500C264 570 276 630 284 668L298 790H324L312 662C320 600 316 540 310 490Z" fill="#ffe6d6"/>
      <path d="M213 578Q236 590 258 580C256 620 254 650 252 668L244 790H218L222 668Q212 636 213 578ZM266 580Q290 590 314 576C316 610 314 640 312 662L324 790H298L284 668Q270 630 266 580Z" fill="#241f3a"/>
      <path d="M216 752H248L246 834Q240 846 204 844Q190 838 200 822L216 808ZM294 752H326L330 808L346 822Q354 838 338 844Q304 846 296 834Z" fill="#14111f"/>
      <path d="M216 776H247M295 776H327" stroke="#ff9a2e" stroke-width="6" fill="none"/>
      <!-- pleated skirt -->
      <path d="M220 410H304L356 540Q310 566 262 552Q214 566 168 540Z" fill="#2a2748"/>
      <path d="M234 416L204 551M250 418L236 558M274 418L290 558M290 416L322 551" stroke="#4c4780" fill="none"/>
      <!-- neck, top, jacket -->
      <path d="M248 200V246Q262 260 276 246V200Z" fill="#ffe6d6"/>
      <path d="M226 240Q262 268 298 240L306 420H218Z" fill="#f4f1fb"/>
      <path d="M226 238L188 256C176 300 190 350 208 372L198 428L246 420L238 300ZM298 238L336 256C348 300 334 350 316 372L326 428L278 420L286 300Z" fill="#343a86"/>
      <path d="M226 238L238 300L214 290ZM298 238L286 300L310 290Z" fill="#474ea8"/>
      <path d="M238 300L246 420M286 300L278 420" stroke="#ff9a2e" stroke-width="5" fill="none"/>
      <path d="M236 250L262 278L288 250L280 246L262 264L244 246ZM262 278L248 318L262 308L276 318Z" fill="#e0527a"/>
      <!-- resting arm, hand on hip -->
      <path d="M192 256C160 274 148 320 140 352L196 414L212 398L170 348L196 298Z" fill="#343a86"/>
      <path d="M194 404Q192 424 210 426Q222 420 212 398Z" fill="#ffe6d6"/>
    </g>
    <g ${place}>${h.front}</g>
    <path d="M320 70L354 52L348 92ZM320 70L340 108L308 100Z" fill="#ff9a2e" stroke="#7a3f0a" stroke-width="3"/>
    <!-- pull cord -->
    <g class="noa__cord" stroke="#0b0a12" stroke-linecap="round">
      <path d="M484 -40V54" fill="none" stroke="#c9c4dc" stroke-width="7" stroke-dasharray="3 9"/>
      <circle cx="484" cy="76" r="22" fill="none" stroke="#0b0a12" stroke-width="17"/>
      <circle cx="484" cy="76" r="22" fill="none" stroke="#ff9a2e" stroke-width="9"/>
    </g>
    <!-- reaching arm: pivots at the shoulder -->
    <g class="noa__arm" stroke="#1d1530" stroke-width="3" stroke-linejoin="round">
      <path d="M318 248Q352 244 358 282L354 370L348 446H322L316 366L312 282Z" fill="#343a86"/>
      <path d="M320 428H350" stroke="#ff9a2e" stroke-width="8"/>
      <path d="M322 446Q318 478 330 490Q344 498 350 482Q358 466 348 446Z" fill="#ffe6d6"/>
    </g>
  </svg>`;
  };

  const wrap = document.createElement("div");
  wrap.className = "night-wrap";
  if (NIGHT_IMAGE) {
    const img = Object.assign(new Image(), { src: NIGHT_IMAGE, alt: "Night character" });
    img.className = "noa";
    wrap.append(img);
  } else {
    wrap.innerHTML = nightArt();
  }

  const fx = document.createElement("div");
  fx.className = "shift-fx";
  fx.setAttribute("aria-hidden", "true");
  fx.innerHTML = `<i></i><i></i><i></i><b class="shift-fx__burst"></b><span class="shift-fx__word"></span>`;

  const label = document.createElement("span");
  label.className = "vertical-jp vertical-jp--night";
  label.textContent = "夜・ノア";

  panel.append(wrap, fx, label);
  document.documentElement.classList.add("night-ready");

  const word = fx.querySelector(".shift-fx__word");
  let timers = [];
  let busy = false;
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const reset = () => {
    timers.forEach(clearTimeout);
    timers = [];
    busy = false;
    panel.classList.remove("to-night", "to-day", "reaching", "pulling", "firing");
  };

  function shift(theme) {
    reset();
    if (reduce) return;
    void panel.offsetWidth; // restart the animations
    word.textContent = theme === "night" ? "変身！" : "もどる！";
    panel.classList.add(theme === "night" ? "to-night" : "to-day");
    later(reset, 1300);
  }
  document.addEventListener("themechange", e => shift(e.detail));

  function pull() {
    if (busy) return;
    if (reduce) return window.Site.setTheme("paper");
    reset();
    busy = true;
    const box = panel.getBoundingClientRect();
    if (box.top < 0 || box.top > innerHeight * .4) {
      panel.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    later(() => panel.classList.add("reaching"), 150);
    later(() => panel.classList.add("pulling"), 750);
    later(() => { word.textContent = "BANG!"; panel.classList.add("firing"); }, 950);
    later(() => window.Site.setTheme("paper"), 1550); // shift() then clears everything
  }

  window.NightShift = { pull };
})();
