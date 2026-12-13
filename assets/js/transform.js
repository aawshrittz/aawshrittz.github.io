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

  const NOA = `
  <svg class="noa" viewBox="0 0 517 862" role="img" aria-label="Noa, an original night-time character with silver hair and an indigo coat">
    <g stroke="#0b0a12" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
      <!-- hood and back hair -->
      <path d="M168 232C150 196 176 176 210 196L310 196C344 176 368 198 350 236Z" fill="#232659"/>
      <path d="M192 150C182 70 232 44 268 48C330 52 352 104 336 176L352 222L316 206L300 236L218 232L200 214L166 226Z" fill="#cfd8ea"/>
      <!-- legs -->
      <path d="M206 500L262 500L256 640L246 790L196 790L204 650Z" fill="#1d1b26"/>
      <path d="M262 500L322 500L330 644L348 786L298 792L272 652Z" fill="#1d1b26"/>
      <path d="M206 640L250 632M278 636L326 628" fill="none" stroke="#4a4762"/>
      <path d="M194 786L248 786L250 826Q250 840 232 840L164 840Q150 838 156 824Q170 806 194 802Z" fill="#f4f1ea"/>
      <path d="M296 788L350 782L356 800Q386 806 392 824Q394 838 378 838L310 840Q296 838 296 824Z" fill="#f4f1ea"/>
      <path d="M168 826L244 824M304 826L382 822" fill="none" stroke="#ff9a2e" stroke-width="7"/>
      <!-- coat -->
      <path d="M214 222L182 248L168 340L174 470L160 566L232 578L246 470L262 318L280 470L296 578L366 562L350 462L356 338L342 248L310 222L262 260Z" fill="#2d3270"/>
      <path d="M232 236L262 262L292 236L280 500L246 500Z" fill="#eeeaf2"/>
      <path d="M232 236L262 318L246 500M292 236L262 318L280 500" fill="none" stroke="#ff9a2e" stroke-width="6"/>
      <path d="M180 440L222 430M308 430L346 438" fill="none"/>
      <!-- resting arm, hand in pocket -->
      <path d="M186 252Q150 270 142 340L132 412Q132 440 170 456L204 446L198 418L172 410L184 344L204 290Z" fill="#373d85"/>
      <!-- neck and face -->
      <path d="M244 188L244 232Q262 246 280 232L280 188Z" fill="#efc9b2"/>
      <path d="M208 126Q206 188 234 208Q262 232 290 208Q318 186 314 126Q300 84 260 84Q220 84 208 126Z" fill="#f8dcc8"/>
      <path d="M222 144Q236 134 250 144M274 144Q290 134 302 142" fill="none"/>
      <ellipse cx="237" cy="157" rx="9" ry="11" fill="#ffb02e" stroke-width="4"/>
      <ellipse cx="288" cy="156" rx="9" ry="11" fill="#ffb02e" stroke-width="4"/>
      <path d="M250 192Q264 200 278 188" fill="none" stroke-width="4"/>
      <!-- fringe -->
      <path d="M198 158C190 90 224 58 266 58C312 58 340 92 328 164L314 126L306 150L290 100Q270 140 222 152L232 120Q216 130 210 150L206 186Z" fill="#e6ecf8"/>
      <path d="M192 172L166 226L200 214ZM336 176L352 222L316 206Z" fill="#6fd3e0"/>
      <path d="M270 62Q300 78 308 108" fill="none" stroke="#ff9a2e" stroke-width="7"/>
      <!-- headphones round the neck -->
      <path d="M222 214Q262 270 302 214" fill="none" stroke="#0b0a12" stroke-width="12"/>
      <rect x="202" y="200" width="30" height="46" rx="14" fill="#ff8a1f" transform="rotate(-18 217 223)"/>
      <rect x="292" y="200" width="30" height="46" rx="14" fill="#ff8a1f" transform="rotate(18 307 223)"/>
    </g>
    <!-- pull cord -->
    <g class="noa__cord" stroke="#0b0a12" stroke-linecap="round">
      <path d="M484 -40V54" fill="none" stroke="#c9c4dc" stroke-width="7" stroke-dasharray="3 9"/>
      <circle cx="484" cy="76" r="22" fill="none" stroke="#0b0a12" stroke-width="17"/>
      <circle cx="484" cy="76" r="22" fill="none" stroke="#ff9a2e" stroke-width="9"/>
    </g>
    <!-- reaching arm: pivots at the shoulder -->
    <g class="noa__arm" stroke="#0b0a12" stroke-width="5" stroke-linejoin="round">
      <path d="M318 242Q356 238 362 280L358 366L352 446L318 446L314 362L312 280Z" fill="#373d85"/>
      <path d="M318 428L354 428" stroke="#ff9a2e" stroke-width="8"/>
      <path d="M320 446Q316 478 328 490Q342 500 352 484Q360 468 350 446Z" fill="#f8dcc8"/>
    </g>
  </svg>`;

  const wrap = document.createElement("div");
  wrap.className = "night-wrap";
  if (NIGHT_IMAGE) {
    const img = Object.assign(new Image(), { src: NIGHT_IMAGE, alt: "Night character" });
    img.className = "noa";
    wrap.append(img);
  } else {
    wrap.innerHTML = NOA;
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
