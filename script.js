(() => {
  "use strict";

  const header = document.querySelector(".site-header");
  const button = document.querySelector(".menu-toggle");
  const menu = document.getElementById("mobile-nav");
  const year = document.getElementById("current-year");

  if (year) year.textContent = String(Math.max(2027, new Date().getFullYear()));

  function setMenuOpen(open) {
    if (!button || !menu) return;
    menu.hidden = !open;
    button.classList.toggle("is-open", open);
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute("aria-label", window.GTAI18N ? window.GTAI18N.t(open ? "Затвори менюто" : "Отвори менюто") : (open ? "Затвори менюто" : "Отвори менюто"));
    document.body.classList.toggle("menu-is-open", open);
  }

  if (button && menu) {
    button.addEventListener("click", () => setMenuOpen(menu.hidden));
    menu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenuOpen(false));
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !menu.hidden) {
        setMenuOpen(false);
        button.focus();
      }
    });
    document.addEventListener("click", (event) => {
      if (!menu.hidden && !menu.contains(event.target) && !button.contains(event.target)) setMenuOpen(false);
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 1200 && !menu.hidden) setMenuOpen(false);
    });
  }

  // Keep the individual disclosures usable even if scripting is disabled.
  const directory = document.getElementById("service-directory");
  const servicesToggle = document.querySelector(".services-toggle");
  if (directory && servicesToggle) {
    const disclosures = Array.from(directory.querySelectorAll("details"));
    const expanded = () => disclosures.every(item => item.open);
    const syncToggle = () => servicesToggle.toggleAttribute("data-all-open", expanded());
    disclosures.forEach(item => item.addEventListener("toggle", syncToggle));
    servicesToggle.addEventListener("click", () => {
      const open = !expanded();
      disclosures.forEach(item => { item.open = open; });
      syncToggle();
    });
    syncToggle();
    servicesToggle.hidden = false;
  }

  // Recreate the embedded map after a settled layout or pixel-ratio change.
  // Some cross-origin map frames keep their old internal viewport on resize.
  const mapPanel = document.querySelector(".base-location-map");
  if (mapPanel) {
    let frame = mapPanel.querySelector("iframe");
    const dimensions = () => ({
      width: mapPanel.clientWidth,
      height: mapPanel.clientHeight,
      ratio: window.devicePixelRatio || 1,
      stacked: window.innerWidth <= 820
    });
    let last = dimensions();
    let pending;
    function refreshMap() {
      if (!frame || document.fullscreenElement) return;
      clearTimeout(pending);
      pending = setTimeout(() => {
        if (document.fullscreenElement) return;
        const next = dimensions();
        if (!next.width || !next.height) return;
        if (Math.abs(next.width - last.width) < 2 &&
            Math.abs(next.height - last.height) < 2 && next.ratio === last.ratio && next.stacked === last.stacked) return;
        last = next;
        const replacement = frame.cloneNode(false);
        replacement.width = String(next.width);
        replacement.height = String(next.height);
        frame.replaceWith(replacement);
        frame = replacement;
      }, 400);
    }
    if ("ResizeObserver" in window) {
      const resizeObserver = new ResizeObserver(refreshMap);
      resizeObserver.observe(mapPanel);
    }
    window.addEventListener("resize", refreshMap, { passive: true });
    document.addEventListener("fullscreenchange", refreshMap);
    if (window.matchMedia) {
      function watchPixelRatio() {
        const query = window.matchMedia("(resolution: " + (window.devicePixelRatio || 1) + "dppx)");
        if (query.addEventListener) query.addEventListener("change", () => {
          refreshMap();
          watchPixelRatio();
        }, { once: true });
      }
      watchPixelRatio();
    }
  }

  function updateHeader() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 24);
  }
  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();

  const navLinks = document.querySelectorAll('.desktop-nav a[href^="#"]');
  const sections = document.querySelectorAll("#about, #companies, #services, #base, #contacts");
  if ("IntersectionObserver" in window && navLinks.length) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          const active = link.getAttribute("href") === "#" + entry.target.id;
          link.classList.toggle("is-active", active);
          if (active) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-30% 0px -55% 0px", threshold: 0 });
    sections.forEach((section) => observer.observe(section));
  }
})();