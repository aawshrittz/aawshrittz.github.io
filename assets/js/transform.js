/* Night switch effects (home page only).
   The character figure is never changed; this only adds motion around it.
   The theme still works if anything here fails. */
(() => {
  const panel = document.querySelector(".panel--char");
  if (!panel) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const fx = document.createElement("div");
  fx.className = "shift-fx";
  fx.setAttribute("aria-hidden", "true");
  fx.innerHTML = `<i></i><i></i><i></i><b class="shift-fx__burst"></b><span class="shift-fx__word"></span>`;

  panel.append(fx);

  const word = fx.querySelector(".shift-fx__word");
  let timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const reset = () => {
    timers.forEach(clearTimeout);
    timers = [];
    panel.classList.remove("to-night", "to-day");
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
})();
