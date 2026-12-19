(() => {
  "use strict";

  const header = document.querySelector(".site-header");
  const button = document.querySelector(".menu-toggle");
  const menu = document.getElementById("mobile-nav");
  const year = document.getElementById("current-year");

  if (year) year.textContent = String(new Date().getFullYear());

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
      if (!menu.hidden && !header.contains(event.target)) setMenuOpen(false);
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
    const compact = window.matchMedia("(max-width: 1000px)").matches;
    disclosures.forEach(item => {
      if (compact) item.open = false;
      item.addEventListener("toggle", syncToggle);
    });
    servicesToggle.addEventListener("click", () => {
      const open = !expanded();
      disclosures.forEach(item => { item.open = open; });
      syncToggle();
    });
    syncToggle();
    servicesToggle.hidden = false;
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