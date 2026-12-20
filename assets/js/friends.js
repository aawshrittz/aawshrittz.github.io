(() => {
  const friends = window.FRIENDS || [];
  const cast = document.getElementById("cast");
  const dialog = document.getElementById("meet");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const HEART = `<svg class="heart" viewBox="0 0 24 24" role="img" aria-label="especially close to my heart"><path d="M12 21C5 15.500 2.500 12 2.500 8.500a4.800 4.800 0 0 1 9.500-1.500 4.800 4.800 0 0 1 9.500 1.500C21.500 12 19 15.500 12 21Z"/></svg>`;

  const STAR = `<svg class="star" viewBox="0 0 24 24" role="img" aria-label="star"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6-4.9-4.6 6.6-.8z"/></svg>`;
  // Aishal keeps the heart; everyone else gets a star
  const badge = f => (f.special ? HEART : STAR);

  /* ---------- original anime portraits (head comes from anime.js) ---------- */
  const OUTFIT = {
    gakuran: `<path d="M36 362C42 292 88 270 126 262L150 280L174 262C212 270 258 292 264 362Z" fill="#20202e"/><path d="M122 250L150 280L130 296L114 266ZM178 250L150 280L170 296L186 266Z" fill="#2e2e42"/><g fill="#f4c64e"><circle cx="150" cy="306" r="6"/><circle cx="150" cy="336" r="6"/></g>`,
    shirt:   `<path d="M40 362C46 290 90 270 128 262H172C210 270 254 290 260 362Z" fill="#f2f4fa"/><path d="M128 260L150 282L134 296L116 268ZM172 260L150 282L166 296L184 268Z" fill="#fff"/><path d="M143 282H157L164 362H136Z" fill="#8c2438"/>`,
    hoodie:  `<path d="M32 362C40 288 84 268 122 258C132 284 168 284 178 258C216 268 260 288 268 362Z" fill="#e8592f"/><path d="M122 258C112 270 120 296 150 300C180 296 188 270 178 258C168 282 132 282 122 258Z" fill="#b93f1d"/><path d="M136 296L132 344M164 296L168 344" stroke="#fff" fill="none"/>`,
    sailor:  `<path d="M48 362C54 292 94 270 130 262H170C206 270 246 292 252 362Z" fill="#fff6ee"/><path d="M128 260L150 304L172 260L214 278L176 322L150 306L124 322L86 278Z" fill="#6a4c93"/><path d="M150 304L124 296L132 322ZM150 304L176 296L168 322ZM144 306L136 344L150 334L164 344L156 306Z" fill="#e0527a"/>`,
    coat:    `<path d="M34 362C40 290 82 266 118 254L150 292L182 254C218 266 260 290 266 362Z" fill="#3a4152"/><path d="M118 236L150 292L120 312L94 262ZM182 236L150 292L180 312L206 262Z" fill="#4a5368"/><path d="M134 276L150 296L166 276L162 362H138Z" fill="#171a22"/>`,
    bomber:  `<path d="M34 362C42 290 86 268 124 260H176C214 268 258 290 266 362Z" fill="#1f6b52"/><path d="M122 258Q150 290 178 258L184 270Q150 308 116 270Z" fill="#12231d"/><path d="M150 296V362" stroke="#d9e2dd" fill="none" stroke-width="4"/>`,
  };
  const PROPS = {
    none: "",
    glasses: `<g fill="#bfe4ff" fill-opacity=".14" stroke="#40303f" stroke-width="3"><rect x="99" y="156" width="47" height="36" rx="9"/><rect x="154" y="156" width="47" height="36" rx="9"/><path d="M146 168Q150 164 154 168" fill="none"/></g>`,
    ribbon: `<g fill="#e0527a" stroke="#7c2344" stroke-width="2.5"><path d="M206 98L240 78L236 112ZM206 98L232 130L198 126Z"/><circle cx="207" cy="100" r="9"/></g>`,
    phones: `<path d="M92 262C100 302 200 302 208 262" fill="none" stroke="#20202e" stroke-width="10"/><rect x="74" y="236" width="30" height="46" rx="13" fill="#2b2b3c" transform="rotate(-20 89 259)"/><rect x="196" y="236" width="30" height="46" rx="13" fill="#2b2b3c" transform="rotate(20 211 259)"/>`,
    scar: `<path d="M184 192L202 204M188 202L196 192" stroke="#c4606a" stroke-width="2.5" fill="none"/>`,
  };

  let shot = 0;
  function avatar(f) {
    if (f.image) return `<img src="${esc(f.image)}" alt="Artwork for ${esc(f.name)}"${f.focus ? ` style="object-position:${esc(f.focus)}"` : ""}>`;
    const l = f.look, h = window.Anime.head(l), id = `bg${++shot}`;
    const rays = Array.from({ length: 26 }, (_, i) => `<path d="M150 180L144 -220H156Z" transform="rotate(${i * 360 / 26} 150 180)"/>`).join("");
    return `
    <svg viewBox="0 0 300 360" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Anime portrait for ${esc(f.name)}">
      <defs><radialGradient id="${id}" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="${l.accent}"/><stop offset="1" stop-color="#1a1024"/></radialGradient></defs>
      <rect width="300" height="360" fill="url(#${id})"/>
      <g fill="#fff" opacity=".13">${rays}</g>
      ${h.back}
      <g stroke="#2a1c2c" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">
        <path d="M132 222V264Q150 284 168 264V222Z" fill="#ffe6d6"/>
        <path d="M132 232Q150 260 168 232V250Q150 268 132 250Z" fill="#efbcaa" stroke="none"/>
        ${OUTFIT[l.wear]}
      </g>
      ${h.front}
      <g stroke-linejoin="round" stroke-linecap="round">${PROPS[l.extra]}</g>
    </svg>`;
  }

  /* ---------- cards ---------- */
  cast.innerHTML = friends.map((f, i) => `
    <button type="button" class="card ${f.special ? "card--special" : ""}" data-i="${i}" style="--accent:${esc(f.look.accent)};--delay:${i * 80}ms" aria-haspopup="dialog">
      <span class="card__art">${avatar(f)}</span>
      <span class="card__name">${esc(f.name)}${badge(f)}</span>
      <span class="card__tag">${esc(f.tag || "tap to meet")}</span>
    </button>`).join("");

  /* ---------- introduction popup ---------- */
  const $ = id => document.getElementById(id);
  let closing;
  function showChapters(f) {
    let box = dialog.querySelector(".meet__chapters");
    if (!box) { box = document.createElement("div"); box.className = "meet__chapters"; $("meetIntro").after(box); }
    if (!f.chapters?.length) { box.innerHTML = ""; return; }
    const show = i => {
      const c = f.chapters[i];
      box.querySelectorAll(".chapter-tab").forEach((b, k) => b.setAttribute("aria-selected", k === i));
      box.querySelector(".chapter").innerHTML = `
        <span class="chapter__icon" aria-hidden="true">${esc(c.icon)}</span>
        <h3>${esc(c.title)} <small lang="ja">${esc(c.jp)}</small></h3>
        ${c.body.map(t => `<p>${esc(t)}</p>`).join("")}`;
    };
    box.innerHTML = `
      <div class="chapter-tabs" role="tablist" aria-label="Chapters about ${esc(f.name)}">
        ${f.chapters.map((c, i) => `<button type="button" role="tab" class="chapter-tab" data-i="${i}" aria-selected="false">${esc(c.icon)} ${esc(c.title)}</button>`).join("")}
      </div>
      <div class="chapter" role="tabpanel"></div>`;
    box.querySelector(".chapter-tabs").addEventListener("click", e => {
      const t = e.target.closest(".chapter-tab");
      if (t) show(Number(t.dataset.i));
    });
    show(0);
  }
  function open(f) {
    clearTimeout(closing);
    dialog.classList.remove("closing");
    dialog.style.setProperty("--accent", f.look.accent);
    $("meetArt").innerHTML = avatar(f);
    $("meetName").innerHTML = esc(f.name) + badge(f);
    $("meetTag").textContent = f.tag || "A chapter still being written";
    // a blank line in intro starts a new paragraph
    const intro = $("meetIntro");
    intro.replaceChildren(...(f.intro || `${f.name}'s introduction is coming soon. Some pages take a while to ink.`)
      .split(/\n\s*\n/).map(part => { const p = document.createElement("p"); p.textContent = part.trim(); return p; }));
    const links = Object.entries(f.links || {}).filter(([, url]) => /^https?:\/\//i.test(url));
    showChapters(f);
    $("meetLinks").innerHTML = links.map(([label, url]) => `<a class="btn btn--ghost" href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`).join("");
    if (f.name === "Aishal") {
      const more = document.createElement("button");
      more.type = "button"; more.className = "btn btn--ghost"; more.textContent = "See more";
      more.addEventListener("click", askAdmin);
      $("meetLinks").appendChild(more);
    }
    dialog.showModal();
  }
  /* "See more" asks for the admin password. Only the SHA-256 hash is stored here. */
  const ADMIN_HASH = "fbc34a2ff18745a846b20e1d73a1a4efd638a5eb35b1a9478134ba7e6a823920";
  const sha256 = async text => {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
  };
  async function askAdmin() {
    const typed = prompt("Admin password");
    if (typed === null) return;
    if ((await sha256(typed)) !== ADMIN_HASH) { alert("Wrong password."); return; }
    try { sessionStorage.setItem("aishal-unlocked", "1"); } catch (e) {}
    location.href = "aishal-secret.html";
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
