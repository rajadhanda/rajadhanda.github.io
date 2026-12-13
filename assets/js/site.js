/* ============================================================
   rajadhanda.me — shared scripts
   Theme toggle + subpage fade transitions. Loaded with `defer`.
   The FOUC-prevention theme snippet stays inline in each <head>.
   ============================================================ */

// Theme toggle (persisted to localStorage)
(function () {
  const button = document.getElementById("themeToggle");
  if (!button) return;

  const root = document.documentElement;
  function syncButton() {
    const midnight = root.dataset.theme === "midnight";
    const label = `Switch to ${midnight ? "Daylight" : "Midnight"} mode`;
    button.setAttribute("aria-pressed", String(midnight));
    button.setAttribute("aria-label", label);
    button.title = label;
  }

  syncButton();
  button.addEventListener("click", () => {
    const midnight = root.dataset.theme !== "midnight";
    if (midnight) root.dataset.theme = "midnight";
    else delete root.dataset.theme;
    syncButton();
    try {
      localStorage.setItem("theme", midnight ? "midnight" : "light");
    } catch {
      // The toggle still works when storage is unavailable.
    }
  });
})();

// Subpage fade transition on internal navigation
(function () {
  if (!document.body.classList.contains("subpage")) return;
  const overlay = document.getElementById("pageTransition");
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  // Reset overlay on load and on bfcache restore (back navigation)
  function reset() {
    if (overlay) {
      overlay.classList.remove("active");
      overlay.style.opacity = "0";
      overlay.style.pointerEvents = "none";
    }
    document.body.style.overflow = "";
  }
  reset();
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) reset();
  });
  if (!overlay || reducedMotion) return;

  document
    .querySelectorAll('a[href^="/"], a[href^="./"], a.nav-back')
    .forEach((link) => {
      link.addEventListener("click", function (e) {
        if (
          e.defaultPrevented ||
          e.button !== 0 ||
          e.metaKey ||
          e.ctrlKey ||
          e.shiftKey ||
          e.altKey ||
          this.target === "_blank" ||
          this.hasAttribute("download")
        )
          return;
        const href = this.getAttribute("href");
        if (!href || href === "#" || /^(mailto|tel):/.test(href)) return;
        try {
          const u = new URL(href, window.location.origin);
          if (u.hostname && u.hostname !== window.location.hostname) return;
        } catch (_) {}
        e.preventDefault();
        overlay.classList.add("active");
        setTimeout(() => window.location.assign(href), 300);
      });
    });
})();
