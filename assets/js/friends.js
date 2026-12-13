(() => {
  const friends = window.FRIENDS || [];
  const cast = document.getElementById("cast");
  const dialog = document.getElementById("meet");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const HEART = `<svg class="heart" viewBox="0 0 24 24" role="img" aria-label="especially close to my heart"><path d="M12 21C5 15.500 2.500 12 2.500 8.500a4.800 4.800 0 0 1 9.500-1.500 4.800 4.800 0 0 1 9.500 1.500C21.500 12 19 15.500 12 21Z"/></svg>`;

  /* ---------- original avatar drawings ---------- */
  const INK = "#100e14";
  const HAIR = {
    spiky:  ["M70 190L60 120L84 130L86 68L122 92L150 44L176 90L218 66L214 124L244 118L230 196Z",
             "M84 156L90 96L150 74L212 98L218 160L190 116L178 146L164 108L140 142L134 112Z"],
    swept:  ["M76 200C62 100 108 60 156 62C214 62 242 108 226 200Z",
             "M84 160C78 92 126 66 168 72C212 80 228 116 218 166C202 120 190 110 178 106C160 140 116 148 84 160Z"],
    curly:  ["M76 190a26 26 0 0 1-6-48a28 28 0 0 1 18-44a30 30 0 0 1 44-30a32 32 0 0 1 52 4a30 30 0 0 1 36 36a28 28 0 0 1 10 46a26 26 0 0 1-12 40Z",
             "M84 140a18 18 0 0 1 14-34a22 22 0 0 1 34-18a24 24 0 0 1 38 0a22 22 0 0 1 34 18a18 18 0 0 1 12 34q-18-24-30-12q-12-22-32-4q-20-20-32 4q-20-14-38 12Z"],
    long:   ["M62 300C50 220 62 100 106 76C130 56 178 58 202 78C246 108 250 220 240 300L196 278L150 292L106 278Z",
             "M84 172C78 96 118 70 152 70C192 70 226 98 218 176C204 140 186 118 166 102C150 132 116 150 84 172Z"],
    beanie: ["M78 200L74 130H228L224 200Z",
             "M72 134C74 68 112 46 150 46C192 46 228 70 228 134Q150 112 72 134Z"],
    crop:   ["M84 168C76 90 112 70 150 70C194 70 224 94 216 168Z",
             "M88 130C96 82 130 68 162 74C196 78 214 100 214 132L190 108L172 122L160 100L128 118L124 102Z"],
  };
  const EYES = {
    open:   `<ellipse cx="124" cy="162" rx="8" ry="11" fill="${INK}"/><ellipse cx="178" cy="162" rx="8" ry="11" fill="${INK}"/><circle cx="127" cy="158" r="3" fill="#fff" stroke="none"/><circle cx="181" cy="158" r="3" fill="#fff" stroke="none"/>`,
    sharp:  `<path d="M108 156L140 162Q134 174 120 172Z M194 156L162 162Q168 174 182 172Z" fill="${INK}"/>`,
    happy:  `<path d="M110 166Q124 150 138 166M164 166Q178 150 192 166" fill="none" stroke-width="6"/>`,
    sleepy: `<path d="M110 160H138M164 160H192" fill="none" stroke-width="6"/><path d="M116 162Q124 176 132 162M170 162Q178 176 186 162" fill="${INK}"/>`,
  };
  const MOUTH = {
    smile: `<path d="M134 202Q151 216 168 202" fill="none"/>`,
    grin:  `<path d="M128 198H174Q166 222 151 222Q136 222 128 198Z" fill="#fff"/>`,
    laugh: `<path d="M130 198H172Q168 228 151 228Q134 228 130 198Z" fill="#8e2436"/>`,
    smirk: `<path d="M136 208Q158 212 172 196" fill="none"/>`,
  };
  const EXTRA = {
    band:       `<path d="M84 122Q150 100 218 122L216 140Q150 120 86 140Z" fill="#f4efe6"/><circle cx="150" cy="122" r="7" fill="#e4572e"/>`,
    glasses:    `<g fill="rgba(255,255,255,.18)"><rect x="102" y="146" width="44" height="34" rx="12"/><rect x="156" y="146" width="44" height="34" rx="12"/></g><path d="M146 158H156" fill="none"/>`,
    headphones: `<path d="M80 168C70 40 232 40 222 168" fill="none" stroke-width="14"/><rect x="62" y="146" width="30" height="56" rx="14" fill="#ffd23f"/><rect x="210" y="146" width="30" height="56" rx="14" fill="#ffd23f"/>`,
    star:       `<path d="M206 98l7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2Z" fill="#ffd86b"/><g stroke="#e56b92" stroke-width="3"><path d="M106 186l-5 9M118 186l-5 9M186 186l-5 9M198 186l-5 9"/></g>`,
    plaster:    `<rect x="136" y="178" width="30" height="12" rx="4" fill="#f2c48d" transform="rotate(-8 151 184)"/>`,
    goggles:    `<path d="M84 116H218" fill="none" stroke-width="10"/><g fill="#8fe6ff"><circle cx="124" cy="112" r="20"/><circle cx="178" cy="112" r="20"/></g>`,
  };

  function avatar(f) {
    if (f.image) return `<img src="${esc(f.image)}" alt="Artwork for ${esc(f.name)}">`;
    const l = f.look, [back, front] = HAIR[l.hair];
    const rays = Array.from({ length: 18 }, (_, i) => `<path d="M150 170L150 -200" transform="rotate(${i * 20} 150 170)"/>`).join("");
    return `
    <svg viewBox="0 0 300 360" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Drawn avatar for ${esc(f.name)}">
      <rect width="300" height="360" fill="${l.accent}"/>
      <g stroke="#fff" stroke-width="7" opacity=".22">${rays}</g>
      <circle cx="150" cy="170" r="112" fill="#fff" opacity=".16"/>
      <g stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
        <path d="${back}" fill="${l.hairColor}"/>
        <path d="M40 366C46 280 88 254 128 246H172C212 254 254 280 260 366Z" fill="${l.wear}"/>
        <path d="M128 214V250Q150 278 172 250V214Z" fill="#eec3a4"/>
        <path d="M90 140C90 200 112 244 151 244C190 244 212 200 212 140C204 96 180 86 151 86C122 86 96 96 90 140Z" fill="#fbdcc4"/>
        <path d="M108 140Q122 132 138 140M164 140Q180 132 194 140" fill="none"/>
        ${EYES[l.eyes]}
        ${MOUTH[l.mouth]}
        <path d="${front}" fill="${l.hairColor}"/>
        ${EXTRA[l.extra] || ""}
      </g>
    </svg>`;
  }

  /* ---------- cards ---------- */
  cast.innerHTML = friends.map((f, i) => `
    <button type="button" class="card ${f.special ? "card--special" : ""}" data-i="${i}" style="--accent:${esc(f.look.accent)};--delay:${i * 80}ms" aria-haspopup="dialog">
      <span class="card__art">${avatar(f)}</span>
      <span class="card__name">${esc(f.name)}${f.special ? HEART : ""}</span>
      <span class="card__tag">${esc(f.tag || "tap to meet")}</span>
    </button>`).join("");

  /* ---------- introduction popup ---------- */
  const $ = id => document.getElementById(id);
  let closing;
  function open(f) {
    clearTimeout(closing);
    dialog.classList.remove("closing");
    dialog.style.setProperty("--accent", f.look.accent);
    $("meetArt").innerHTML = avatar(f);
    $("meetName").innerHTML = esc(f.name) + (f.special ? HEART : "");
    $("meetTag").textContent = f.tag || "A chapter still being written";
    $("meetIntro").textContent = f.intro || `${f.name}'s introduction is coming soon. Some pages take a while to ink.`;
    const links = Object.entries(f.links || {}).filter(([, url]) => /^https?:\/\//i.test(url));
    $("meetLinks").innerHTML = links.map(([label, url]) => `<a class="btn btn--ghost" href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`).join("");
    dialog.showModal();
  }
  function close() {
    if (!dialog.open || dialog.classList.contains("closing")) return;
    dialog.classList.add("closing");
    closing = setTimeout(() => { dialog.close(); dialog.classList.remove("closing"); }, reduce ? 0 : 220);
  }
  cast.addEventListener("click", e => {
    const card = e.target.closest(".card");
    if (card) open(friends[card.dataset.i]);
  });
  dialog.querySelector(".meet__close").addEventListener("click", close);
  dialog.addEventListener("click", e => { if (e.target === dialog) close(); }); // backdrop
  dialog.addEventListener("cancel", e => { e.preventDefault(); close(); });     // Esc
})();
