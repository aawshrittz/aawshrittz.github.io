(() => {
  const data = window.MUSIC || {};
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const art = item => item?.art
    ? `<img class="cover" src="${esc(item.art)}" alt="Artwork for ${esc(item.title)}" loading="lazy">`
    : `<span class="cover cover--empty" aria-hidden="true">♪</span>`;
  const links = item => [["Spotify", item.spotify], ["YouTube Music", item.youtubeMusic]]
    .filter(([, url]) => /^https:\/\//i.test(url || ""))
    .map(([name, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener">${name} ↗</a>`).join("");
  const empty = (code, text) => `<div class="empty"><b>${code}</b><p>${text}</p></div>`;
  const card = (item, sub) => `
    <article class="track">
      ${art(item)}
      <h3>${esc(item.title)}</h3>
      <p>${esc(sub)}</p>
      <div class="track__links">${links(item)}</div>
    </article>`;

  const now = data.nowPlaying;
  const bars = Array.from({ length: 28 }, (_, i) => `<i style="--d:${(i * 137) % 900}ms;--h:${25 + (i * 53) % 75}%"></i>`).join("");
  $("nowPlaying").innerHTML = `
    <div class="player ${now ? "" : "player--idle"}">
      ${art(now)}
      <div class="player__info">
        <p class="sys">${now ? "SIGNAL DETECTED" : "STANDBY · NO SIGNAL"}</p>
        <h3>${esc(now?.title || "Nothing on the deck yet")}</h3>
        <p>${esc(now?.artist || "A song will appear here once it's added.")}</p>
        ${now?.note ? `<p>${esc(now.note)}</p>` : ""}
        <div class="eq" aria-hidden="true">${bars}</div>
        <div class="track__links">${now ? links(now) : ""}</div>
      </div>
    </div>`;

  const songs = data.collection || [], lists = data.playlists || [], log = data.log || [];
  $("tracks").innerHTML = songs.length ? songs.map(s => card(s, s.artist)).join("")
    : empty("DATA // EMPTY", "No songs filed yet. The shelves are ready.");
  $("lists").innerHTML = lists.length ? lists.map(p => card(p, p.description)).join("")
    : empty("DATA // PENDING", "Personal playlists will be stored here.");
  $("entries").innerHTML = log.length ? log.map(e => `
      <article class="entry"><time>${esc(e.date)}</time><h3>${esc(e.title)}</h3><p>${esc(e.note)}</p></article>`).join("")
    : empty("LOG // BLANK", "Notes on songs, albums and discoveries go here.");

  const blocks = document.querySelectorAll(".block");
  if ("IntersectionObserver" in window) {
    document.documentElement.classList.add("animate");
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { threshold: .1 });
    blocks.forEach(b => io.observe(b));
  }
})();
