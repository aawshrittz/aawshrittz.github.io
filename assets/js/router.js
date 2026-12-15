/* Page changes without a full reload. Home, Friends and Music each live in a .pane.
   Moving between them swaps panes, so the Music page's YouTube player keeps playing.
   The nav, cursor, sfx layer and music mini player stay in place for every page. */
(() => {
  const PANES = {
    home: {
      file: "index.html", title: "Aawshrit", body: "",
      scripts: ["assets/js/main.js", "assets/js/posts.js", "assets/js/transform.js"],
    },
    friends: {
      file: "friends.html", title: "Friends — Aawshrit", body: "friends-page",
      scripts: ["assets/js/anime.js", "assets/js/friends.data.js", "assets/js/friends.js"],
    },
    music: {
      file: "music.html", title: "Music — Aawshrit", body: "music-page",
      scripts: ["assets/js/music.data.js", "assets/js/music.js"],
    },
  };

  // Which page a URL belongs to, or null if it is not one of ours.
  const keyOf = href => {
    const u = new URL(href, location.href);
    if (u.origin !== location.origin) return null;
    const name = u.pathname.split("/").pop() || "index.html";
    return Object.keys(PANES).find(k => PANES[k].file === name) || null;
  };

  const paneOf = key => document.querySelector(`.pane[data-pane="${key}"]`);
  const panes = () => [...document.querySelectorAll(".pane")];
  let current = document.querySelector(".pane")?.dataset.pane || "home";
  let bodyClass = PANES[current].body;
  let busy = false;

  // Scripts already on the page, so nothing runs twice.
  const loaded = new Set([...document.scripts].map(s => s.getAttribute("src")).filter(Boolean));
  function loadScripts(list) {
    return list.reduce((chain, src) => chain.then(() => new Promise((ok, fail) => {
      if (loaded.has(src)) return ok();
      const s = document.createElement("script");
      s.src = src;
      s.onload = () => { loaded.add(src); ok(); };
      s.onerror = () => fail(new Error(src));
      document.body.appendChild(s);
    })), Promise.resolve());
  }

  async function fetchPane(key) {
    const res = await fetch(PANES[key].file);
    if (!res.ok) throw new Error(`${PANES[key].file}: ${res.status}`);
    const doc = new DOMParser().parseFromString(await res.text(), "text/html");
    return document.importNode(doc.querySelector(".pane"), true);
  }

  function activate(key) {
    panes().forEach(p => { p.hidden = p.dataset.pane !== key; });
    if (bodyClass) document.body.classList.remove(bodyClass);
    bodyClass = PANES[key].body;
    if (bodyClass) document.body.classList.add(bodyClass);
    document.title = PANES[key].title;
    document.dispatchEvent(new CustomEvent("panechange", { detail: key }));
    document.querySelectorAll(".nav__links a[href]").forEach(a => {
      // Chapters, Panels and About are hash links on the home page; only page links get aria-current.
      if (!a.hash && keyOf(a.href) === key) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    current = key;
  }

  function scrollToHash(hash) {
    if (!hash) return false;
    const el = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!el) return false;
    el.scrollIntoView();
    return true;
  }

  async function go(href, { push = true, wipe = true } = {}) {
    const key = keyOf(href);
    if (!key || key === current || busy) return;
    busy = true;
    // If a page change stalls, fall back to a normal page load instead of ignoring every tap.
    const watchdog = setTimeout(() => { location.href = href; }, 8000);
    try {
      if (wipe) await window.Wipe?.cover();
      let pane = paneOf(key);
      if (!pane) {
        pane = await fetchPane(key);
        panes().pop().after(pane);
        pane.hidden = true;
        pane.querySelectorAll("#year, #year2").forEach(el => { el.textContent = new Date().getFullYear(); });
        await loadScripts(PANES[key].scripts);
      }
      activate(key);
      const url = new URL(href, location.href);
      if (push) history.pushState({ pane: key }, "", url.href);
      if (!scrollToHash(url.hash)) window.scrollTo(0, 0);
      if (wipe) window.Wipe?.reveal();
    } catch (err) {
      // Anything unexpected: fall back to a normal page load.
      location.href = href;
    } finally {
      clearTimeout(watchdog);
      busy = false;
    }
  }

  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest("a[href]");
    if (!a || a.target || a.hasAttribute("download")) return;
    const key = keyOf(a.href);
    if (!key) return;
    e.preventDefault();
    if (key === current) {
      // Already on this page: scroll instead of reloading it.
      if (!scrollToHash(new URL(a.href, location.href).hash)) window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    go(a.href);
  });

  // Back and forward between pages. Hash changes within a page are handled by that page's own script.
  addEventListener("popstate", () => {
    const key = keyOf(location.href);
    if (key && key !== current) go(location.href, { push: false, wipe: false });
  });
})();
