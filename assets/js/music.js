/* Music page: playlists plus a custom player on the official YouTube IFrame Player API.
   Nothing plays until the visitor presses play or picks a song. */
(() => {
  const data = window.MUSIC || { songs: [], playlists: [], log: [] };
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const byId = new Map(data.songs.map(s => [s.id, s]));
  const tracksOf = list => list.collections.flatMap(c => c.tracks);
  const listById = id => data.playlists.find(p => p.id === id);
  const time = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
  };

  let viewing = data.playlists[0];   // playlist on screen
  let queueList = data.playlists[0]; // playlist that is playing
  let index = 0;                     // position in the playing playlist
  let order = [];                    // shuffled positions
  let shuffle = false, repeat = "off", muted = false, seeking = false;
  let volume = Number(store.get("volume") ?? 80);
  if (!(volume >= 0 && volume <= 100)) volume = 80;
  let player = null, ready = false, wanted = false, pending = false, loaded = null;
  let failures = 0, skipTimer = 0, tapTimer = 0;
  const failed = new Set();

  const current = () => byId.get(tracksOf(queueList)[index]);
  const status = text => { $("status").textContent = text; };

  /* ---------- rendering ---------- */
  function renderShelves() {
    $("shelves").innerHTML = data.playlists.map(p => `
      <button type="button" class="shelf" data-list="${esc(p.id)}" aria-pressed="${p === viewing}">
        <small>PLAYLIST ${esc(p.code)} · ${tracksOf(p).length} TRACKS</small><b>${esc(p.title)}</b>
      </button>`).join("");
  }

  function renderPlaylist() {
    let n = 0;
    const row = id => {
      const s = byId.get(id), i = n++;
      return `<li><button type="button" class="song" data-index="${i}" data-id="${esc(s.id)}">
        <span class="song__n">${String(i + 1).padStart(2, "0")}</span>
        <img src="${esc(s.thumbnail)}" alt="" loading="lazy" width="72" height="40">
        <span><b>${esc(s.title)}</b><small>${esc(s.artist)}</small></span>
        <span class="song__eq" aria-hidden="true"><i></i><i></i><i></i></span>
      </button></li>`;
    };
    const many = viewing.collections.length > 1;
    $("playlist").innerHTML = `
      <header class="playlist__head">
        <div><p class="sys">PLAYLIST ${esc(viewing.code)} · <span lang="ja">${esc(viewing.jp)}</span></p><h2>${esc(viewing.title)}</h2><p>${esc(viewing.blurb)}</p></div>
        <button type="button" class="playall" id="playAll">▶ PLAY ALL</button>
      </header>
      ${many ? `<nav class="jumps" aria-label="Anime collections">${viewing.collections.map(c => `<a href="#set-${esc(c.id)}" data-set="${esc(c.id)}">${esc(c.title)}</a>`).join("")}</nav>` : ""}
      ${viewing.collections.map(c => `
        <section class="set" id="set-${esc(c.id)}" data-set="${esc(c.id)}">
          ${c.title ? `<header class="set__head"><h3>${esc(c.title)}</h3><span lang="ja">${esc(c.jp)}</span></header>` : ""}
          <ol class="songs">${c.tracks.map(row).join("")}</ol>
        </section>`).join("")}`;
    mark();
  }

  function mark() {
    document.querySelectorAll(".song").forEach(el => {
      const on = viewing === queueList && Number(el.dataset.index) === index && loaded !== null;
      el.classList.toggle("current", on);
      el.classList.toggle("failed", failed.has(el.dataset.id));
      if (on) el.setAttribute("aria-current", "true"); else el.removeAttribute("aria-current");
    });
  }

  function showSong() {
    const s = current();
    $("nowList").textContent = `${queueList.title} · ${String(index + 1).padStart(2, "0")} / ${tracksOf(queueList).length}`;
    $("nowTitle").textContent = s.title;
    $("nowArtist").textContent = s.artist;
    $("nowAlbum").textContent = s.album;
    showLyrics(s);
    $("dockTitle").textContent = s.title;
    $("dockArtist").textContent = s.artist;
    $("dockArt").src = s.thumbnail;
    mark();
  }

  /* Lyrics button: only for songs in the sad-hours playlist. It opens a lyrics search
     in a new tab; lyrics text is not hosted here. */
  function showLyrics(s) {
    const link = $("lyrics");
    const sad = s.playlists.includes("sad-hours");
    link.hidden = !sad;
    if (!sad) return;
    link.href = `https://www.google.com/search?q=${encodeURIComponent(`${s.artist} ${s.title} lyrics`)}`;
  }

  function setPlaying(on) {
    document.body.classList.toggle("is-playing", on);
    document.querySelectorAll('#play, [data-do="play"]').forEach(b => b.setAttribute("aria-label", on ? "Pause" : "Play"));
    // the "For Aishal" playlist swaps the snow for falling hearts
    const hearts = !!on && queueList?.id === "for-aishal";
    document.body.classList.toggle("hearts-on", hearts);
    if (hearts) ensureHearts();
  }

  function ensureHearts() {
    if (document.getElementById("heartRain")) return;
    const box = document.createElement("div");
    box.id = "heartRain";
    box.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 18; i++) {
      const h = document.createElement("span");
      h.className = "heart-drop";
      h.textContent = i % 3 === 0 ? "♡" : "♥";
      h.style.left = Math.random() * 100 + "vw";
      h.style.fontSize = (12 + Math.random() * 16) + "px";
      h.style.animationDuration = (7 + Math.random() * 7) + "s";
      h.style.animationDelay = (-Math.random() * 12) + "s";
      box.appendChild(h);
    }
    document.body.appendChild(box);
  }

  /* remember where the listener is: playlist, song and time, so the next visit picks up there */
  const RESUME_KEY = "music-resume";
  function saveResume() {
    if (!ready || loaded === null) return;
    const at = Math.floor(player.getCurrentTime?.() || 0);
    store.set(RESUME_KEY, JSON.stringify({ list: queueList.id, index, time: at }));
  }

  function progress() {
    if (!ready || loaded === null) return;
    const all = player.getDuration?.() || 0, at = player.getCurrentTime?.() || 0;
    saveResume();
    $("seek").disabled = !all;
    $("timeAll").textContent = all ? time(all) : "--:--";
    if (!seeking) {
      $("seek").value = all ? Math.round(at / all * 1000) : 0;
      $("timeNow").textContent = time(at);
    }
    $("dockBar").style.width = all ? `${Math.min(100, at / all * 100)}%` : "0";
  }

  function restoreResume() {
    let r = null;
    try { r = JSON.parse(store.get(RESUME_KEY) || "null"); } catch { r = null; }
    const list = r && listById(r.list);
    if (!list || !tracksOf(list)[r.index]) return null;
    queueList = list; viewing = list; index = r.index;
    order = [];
    return { time: Math.max(0, Number(r.time) || 0) };
  }

  /* ---------- playback ---------- */
  function load(autoplay) {
    const s = current();
    clearTimeout(skipTimer);
    clearTimeout(tapTimer);
    loaded = s.id;
    wanted = autoplay;
    failed.delete(s.id);
    showSong();
    setPlaying(false);
    $("seek").value = 0; $("seek").disabled = true;
    $("timeNow").textContent = "0:00"; $("timeAll").textContent = "--:--"; $("dockBar").style.width = "0";
    if (!ready) { pending = true; status("CONNECTING TO YOUTUBE…"); return; }
    if (autoplay) {
      status("LOADING…");
      player.loadVideoById(s.videoId);
      // Some phones block script-started playback until the video itself is tapped.
      tapTimer = setTimeout(() => {
        const state = player.getPlayerState?.();
        if (wanted && state !== 1 && state !== 3 && !failed.has(s.id)) status("PRESS ▶ ON THE SCREEN TO START");
      }, 6000);
    } else {
      status("READY");
      player.cueVideoById(s.videoId);
    }
  }

  function toggle() {
    if (loaded === null) return load(true);
    if (!ready) return;
    if (failed.has(loaded)) return load(true);
    const state = player.getPlayerState();
    if (state === 1 || state === 3) { wanted = false; player.pauseVideo(); }
    else { wanted = true; player.playVideo(); }
  }

  function reshuffle() {
    order = tracksOf(queueList).map((_, i) => i).filter(i => i !== index);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    order.unshift(index);
  }

  /* step: +1 or -1. Returns false when the end is reached and repeat is off. */
  function move(step, autoplay, wrap) {
    const n = tracksOf(queueList).length;
    const seq = shuffle ? order : null;
    let at = (seq ? seq.indexOf(index) : index) + step;
    if (at >= n || at < 0) {
      if (!wrap) return false;
      at = (at + n) % n;
    }
    index = seq ? seq[at] : at;
    load(autoplay);
    return true;
  }

  const next = () => { failures = 0; move(1, true, true); };
  const prev = () => {
    failures = 0;
    if (ready && loaded !== null && !failed.has(loaded) && player.getCurrentTime() > 4) return player.seekTo(0, true);
    move(-1, true, true);
  };

  function onState({ data: state }) {
    if (state === 1) { failures = 0; clearTimeout(tapTimer); setPlaying(true); status("SIGNAL LOCKED · PLAYING"); }
    else if (state === 2) { setPlaying(false); status("PAUSED"); }
    else if (state === 3) status("BUFFERING…");
    else if (state === 0) {
      setPlaying(false);
      if (repeat === "one") { player.seekTo(0, true); player.playVideo(); }
      else if (!move(1, true, repeat === "all")) status("END OF PLAYLIST");
    }
    progress();
  }

  function onError({ data: code }) {
    const s = current();
    clearTimeout(tapTimer);
    setPlaying(false);
    failed.add(s.id);
    mark();
    const why = code === 101 || code === 150 ? "THE OWNER DOES NOT ALLOW EMBEDDING"
      : code === 100 ? "VIDEO REMOVED OR PRIVATE" : `PLAYBACK ERROR ${code}`;
    const size = tracksOf(queueList).length;
    if (!wanted) return status(why);
    if (++failures >= Math.min(5, size)) { wanted = false; return status(`${why} · STOPPED`); }
    status(`${why} · SKIPPING…`);
    skipTimer = setTimeout(() => { if (!move(1, true, repeat === "all")) status(why); }, 2500);
  }

  function connect() {
    if (player || !window.YT?.Player) return;
    player = new YT.Player("yt", {
      width: "100%", height: "100%",
      playerVars: { playsinline: 1, rel: 0, controls: 0, disablekb: 1, origin: location.origin },
      events: {
        onReady: () => {
          ready = true;
          player.setVolume(volume);
          if (muted) player.mute();
          if (pending) { pending = false; load(wanted); }
          else if (loaded === null) {
            const saved = restoreResume();
            showSong();
            if (saved) {
              status("READY · TAP PLAY TO CONTINUE");
              loaded = current().id;
              player.cueVideoById({ videoId: current().videoId, startSeconds: saved.time });
              renderShelves(); renderPlaylist();
            } else {
              status("STANDBY · SELECT A TRACK");
              loaded = current().id;
              player.cueVideoById(current().videoId);
            }
            mark();
          }
        },
        onStateChange: onState,
        onError,
        onAutoplayBlocked: () => status("PRESS ▶ ON THE SCREEN TO START"),
      },
    });
  }

  function loadApi() {
    window.onYouTubeIframeAPIReady = connect;
    if (window.YT?.Player) return connect();
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    tag.onerror = () => status("YOUTUBE COULD NOT BE REACHED · RELOAD TO RETRY");
    document.head.appendChild(tag);
  }

  /* ---------- controls ---------- */
  $("eq").innerHTML = Array.from({ length: 36 }, (_, i) => `<i style="--d:-${(i * 137) % 700}ms;--h:${35 + (i * 53) % 65}%"></i>`).join("");
  renderShelves();
  renderPlaylist();

  $("shelves").addEventListener("click", e => {
    const button = e.target.closest("[data-list]");
    if (!button) return;
    viewing = listById(button.dataset.list);
    $("shelves").querySelectorAll("[data-list]").forEach(b => b.setAttribute("aria-pressed", b === button));
    renderPlaylist();
  });

  $("playlist").addEventListener("click", e => {
    const song = e.target.closest(".song"), all = e.target.closest("#playAll");
    if (!song && !all) return;
    queueList = viewing;
    index = song ? Number(song.dataset.index) : shuffle ? Math.floor(Math.random() * tracksOf(queueList).length) : 0;
    if (shuffle) reshuffle();
    failures = 0;
    load(true);
  });

  $("play").addEventListener("click", toggle);
  $("next").addEventListener("click", next);
  $("prev").addEventListener("click", prev);
  $("dock").addEventListener("click", e => {
    const action = e.target.closest("[data-do]")?.dataset.do;
    if (action) ({ play: toggle, next, prev })[action]();
  });

  $("shuffle").addEventListener("click", () => {
    shuffle = !shuffle;
    if (shuffle) reshuffle();
    $("shuffle").setAttribute("aria-pressed", shuffle);
  });
  $("repeat").addEventListener("click", () => {
    repeat = { off: "all", all: "one", one: "off" }[repeat];
    $("repeat").textContent = `RPT ${repeat.toUpperCase()}`;
    $("repeat").classList.toggle("on", repeat !== "off");
  });

  $("seek").addEventListener("input", () => {
    seeking = true;
    $("timeNow").textContent = time($("seek").value / 1000 * (player?.getDuration?.() || 0));
  });
  $("seek").addEventListener("change", () => {
    seeking = false;
    if (ready) player.seekTo($("seek").value / 1000 * player.getDuration(), true);
  });

  function showVolume() {
    $("volume").value = volume;
    $("volumeNum").textContent = muted ? 0 : volume;
    $("mute").setAttribute("aria-pressed", muted);
  }
  $("volume").addEventListener("input", () => {
    volume = Number($("volume").value);
    muted = false;
    store.set("volume", volume);
    if (ready) { player.unMute(); player.setVolume(volume); }
    showVolume();
  });
  $("mute").addEventListener("click", () => {
    muted = !muted;
    if (ready) muted ? player.mute() : player.unMute();
    showVolume();
  });
  showVolume();

  setInterval(progress, 300);
  loadApi();

  /* The mini player appears once the main player scrolls out of view. */
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => { $("dock").hidden = e.isIntersecting || loaded === null; }, { rootMargin: "-70px 0px 0px 0px" })
      .observe($("play"));
  }

  /* ---------- music log ---------- */
  const log = data.log || [];
  $("entries").innerHTML = log.length ? log.map(e => `
      <article class="entry"><time>${esc(e.date)}</time><h3>${esc(e.title)}</h3><p>${esc(e.note)}</p></article>`).join("")
    : `<div class="empty"><b>LOG // BLANK</b><p>Notes on songs, albums and discoveries go here.</p></div>`;

  const blocks = document.querySelectorAll(".block");
  if ("IntersectionObserver" in window) {
    document.documentElement.classList.add("animate");
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { threshold: .1 });
    blocks.forEach(b => io.observe(b));
  }

  addEventListener("pagehide", saveResume);
  document.addEventListener("visibilitychange", () => { if (document.hidden) saveResume(); });

  /* ---------- sections over the music page ----------
     Chapters, Friends and Story open in a layer on top of this page. This page is
     never reloaded, so the player keeps going. Closing the layer just hides it. */
  const stage = $("stage"), stageFrame = $("stageFrame"), stageName = $("stageName");
  function openStage(href, name) {
    stageName.textContent = name;
    stageFrame.src = href;
    stage.hidden = false;
    document.body.classList.add("stage-open");
  }
  function closeStage() {
    stage.hidden = true;
    document.body.classList.remove("stage-open");
    stageFrame.src = "about:blank";
  }
  // The logo links to the home page too, so it opens in the layer rather than reloading this page.
  document.querySelectorAll(".nav__links a, .nav__logo").forEach(a => {
    if (a.getAttribute("aria-current") === "page") return;
    a.addEventListener("click", e => {
      e.preventDefault();
      openStage(a.getAttribute("href"), a.classList.contains("nav__logo") ? "Home" : a.textContent.trim());
    });
  });
  $("stageClose").addEventListener("click", closeStage);
  addEventListener("message", e => {
    if (e.origin === location.origin && e.data === "stage:close") closeStage();
  });
})();
