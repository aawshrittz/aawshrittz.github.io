/* Shared by every page: theme, header state, footer year. */
(() => {
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  const paint = () => meta && meta.setAttribute("content", getComputedStyle(document.body).getPropertyValue("--paper").trim());

  try {
    const saved = localStorage.getItem("theme");
    if (saved) root.dataset.theme = saved;
  } catch {}

  function setTheme(theme) {
    if (root.dataset.theme === theme) return;
    root.dataset.theme = theme;
    try { localStorage.setItem("theme", theme); } catch {}
    paint();
    document.dispatchEvent(new CustomEvent("themechange", { detail: theme }));
  }
  const toggleTheme = () => setTheme(root.dataset.theme === "night" ? "paper" : "night");
  window.Site = { setTheme, toggleTheme };

  paint();
  document.querySelectorAll("#year, #year2").forEach(el => { el.textContent = new Date().getFullYear(); });
  /* "to be continued" on the Reze page fades out, then opens the Osaragi page */
  const tbc = document.querySelector("a.footer__tbc");
  if (tbc && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    tbc.addEventListener("click", e => {
      e.preventDefault();
      document.body.style.transition = "opacity .5s";
      document.body.style.opacity = "0";
      setTimeout(() => { location.href = tbc.href; }, 500);
    });
  }
  const updated = document.getElementById("updated");
  if (updated) updated.textContent = new Date(document.lastModified).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  const nav = document.querySelector(".nav");
  const onScroll = () => nav.classList.toggle("scrolled", scrollY > 30);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();
