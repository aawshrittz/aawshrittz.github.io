/* Loaded by the Chapters, Friends and Story pages. When one of them is shown in the
   section layer on the Music page, a link back to music.html closes the layer instead
   of loading the Music page inside it (which would start a second player). */
(() => {
  if (window.top === window) return;
  document.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    const url = new URL(a.href, location.href);
    if (url.origin === location.origin && /(^|\/)music\.html$/.test(url.pathname)) {
      e.preventDefault();
      parent.postMessage("stage:close", location.origin);
    }
  }, true);
})();
