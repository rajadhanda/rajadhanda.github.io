(() => {
  const article = document.querySelector(".article-content");
  if (!article) return;

  const progress = document.getElementById("readingProgress");
  const backToTop = document.getElementById("scrollToTop");
  const toc = document.getElementById("toc");
  const share = document.getElementById("shareButtons");
  const headings = article.querySelectorAll("h2[id]");
  const links = document.querySelectorAll(".toc a");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  function updateReadingPosition() {
    const top = article.offsetTop;
    const start = progress?.hasAttribute("data-start-at-top") ? 0 : top;
    const end = top + article.offsetHeight - innerHeight;
    const fraction = end > start
      ? (scrollY - start) / (end - start)
      : Number(scrollY >= start);
    const percent = Math.min(100, Math.max(0, fraction * 100)) + "%";

    let active = "";
    for (const heading of headings) {
      if (heading.getBoundingClientRect().top > 100) break;
      active = "#" + heading.id;
    }

    if (progress?.hasAttribute("data-horizontal")) {
      progress.style.width = percent;
    } else {
      progress?.style.setProperty("--progress-height", percent);
    }
    backToTop?.classList.toggle("visible", scrollY > 400);
    toc?.classList.toggle("visible", scrollY > top - 200);
    share?.classList.toggle("visible", scrollY > top - 200);
    for (const link of links) {
      link.classList.toggle("active", link.hash === active);
    }
  }

  window.addEventListener("scroll", updateReadingPosition, { passive: true });
  window.addEventListener("resize", updateReadingPosition);
  window.addEventListener("pageshow", updateReadingPosition);
  updateReadingPosition();

  function scrollBehavior() {
    return reducedMotion.matches ? "instant" : "smooth";
  }

  backToTop?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
  });
  for (const link of links) {
    link.addEventListener("click", (event) => {
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: scrollBehavior() });
    });
  }

  const copy = document.querySelector('.share-btn[aria-label="Copy link"]');
  const icon = copy?.querySelector("use");
  const originalIcon = icon?.getAttribute("href");
  const pageURL = document.querySelector('link[rel="canonical"]')?.href || location.href;
  let resetIcon;
  copy?.addEventListener("click", async (event) => {
    event.preventDefault();
    try {
      await navigator.clipboard.writeText(pageURL);
    } catch {
      window.prompt("Copy this link", pageURL);
      return;
    }
    if (!icon) return;
    clearTimeout(resetIcon);
    icon.setAttribute("href", originalIcon.replace("#link", "#check"));
    copy.setAttribute("aria-label", "Link copied");
    resetIcon = setTimeout(() => {
      icon.setAttribute("href", originalIcon);
      copy.setAttribute("aria-label", "Copy link");
    }, 2000);
  });
})();
