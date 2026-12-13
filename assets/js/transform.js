/* Night switch effects and the pull cord (home page only).
   The character figure is never changed; this only adds motion around it.
   The theme still works if anything here fails. */
(() => {
  const panel = document.querySelector(".panel--char");
  if (!panel) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const cord = document.createElement("div");
  cord.className = "night-cord";
  cord.setAttribute("aria-hidden", "true");

  const fx = document.createElement("div");
  fx.className = "shift-fx";
  fx.setAttribute("aria-hidden", "true");
  fx.innerHTML = `<i></i><i></i><i></i><b class="shift-fx__burst"></b><span class="shift-fx__word"></span>`;

  panel.append(cord, fx);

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
    word.textContent = theme === "night" ? "夜！" : "もどる！";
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
