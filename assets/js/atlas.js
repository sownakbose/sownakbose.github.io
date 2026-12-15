// Each section and research topic is a normal anchor without JavaScript.
(() => {
  "use strict";
  const site = document.querySelector(".bose");
  const intro = site.querySelector(".intro");
  const pages = [...site.querySelectorAll(".page")];
  const nav = site.querySelector("#site-nav");
  const menu = site.querySelector(".menu-toggle");
  const status = site.querySelector(".live-note");
  const narrow = matchMedia("(max-width: 679px)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const topics = site.querySelector(".topics");
  const grid = topics.querySelector(".tiles");
  const tiles = [...grid.querySelectorAll(".tile")];
  const panels = tiles.map((tile) => document.getElementById(tile.getAttribute("aria-controls")));
  const reader = topics.querySelector(".reader");
  const close = reader.querySelector(".close");
  let activePage;
  let activeTopic = -1;
  let transition;

  function animate(node, frames, duration, delay = 0) {
    if (reduced.matches || !node.animate) return;
    return node.animate(frames, {
      duration,
      delay,
      easing: "cubic-bezier(.19,.75,.24,1)",
      fill: "backwards",
    });
  }

  function toggleMenu(open) {
    menu.setAttribute("aria-expanded", String(open));
    menu.querySelector("use").setAttribute("href", open ? "#sb-close" : "#sb-menu");
    nav.classList.toggle("open", open);
    if (open) nav.querySelector("a").focus({ preventScroll: true });
  }
  menu.addEventListener("click", () => toggleMenu(!nav.classList.contains("open")));
  narrow.addEventListener("change", () => toggleMenu(false));
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".bar")) toggleMenu(false);
  });
  document.addEventListener("focusin", (event) => {
    if (!event.target.closest(".bar") && nav.classList.contains("open")) toggleMenu(false);
  });

  // Reveal the project from the actual bounds of its tile at any breakpoint.
  function tileCrop(index) {
    const rect = tiles[index].getBoundingClientRect();
    const bounds = reader.getBoundingClientRect();
    const inset = [
      rect.top - bounds.top,
      bounds.right - rect.right,
      bounds.bottom - rect.bottom,
      rect.left - bounds.left,
    ];
    return "inset(" + inset.map((value) => value + "px").join(" ") + " round var(--radius))";
  }

  function showTopic(index, pageChanged) {
    const previous = activeTopic;
    activeTopic = index;
    transition?.cancel();
    transition = null;
    tiles.forEach((tile, i) => tile.setAttribute("aria-expanded", String(i === index)));
    const full = "inset(0px round var(--radius))";
    if (index < 0) {
      const hide = () => {
        reader.hidden = true;
        grid.inert = false;
        if (!pageChanged && previous >= 0) tiles[previous].focus({ preventScroll: true });
      };
      if (!pageChanged && previous >= 0) {
        transition = animate(reader, [{ clipPath: full }, { clipPath: tileCrop(previous) }], 300);
      }
      if (transition) transition.onfinish = hide;
      else hide();
      return;
    }

    const panel = panels[index];
    panels.forEach((item) => (item.hidden = item !== panel));
    reader.hidden = false;
    if (previous === -1 || pageChanged) {
      close.focus({ preventScroll: true });
      if (!pageChanged)
        transition = animate(reader, [{ clipPath: tileCrop(index) }, { clipPath: full }], 490);
    }
    grid.inert = true;
    animate(
      panel.querySelector("img"),
      [
        { transform: "scale(1.12)", opacity: previous < 0 ? 1 : 0.3 },
        { transform: "scale(1)", opacity: 1 },
      ],
      600,
    );
    animate(
      panel.querySelector(".topic-copy"),
      [
        { opacity: 0, transform: "translateY(10px)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      350,
      previous < 0 ? 100 : 0,
    );
    status.textContent = panel.querySelector("h3").textContent;
    const box = reader.getBoundingClientRect();
    if (pageChanged || box.top < 0 || box.bottom > innerHeight) {
      reader.scrollIntoView({ block: box.height > innerHeight ? "start" : "center" });
    }
  }

  // Keep both the original #team and #home bookmarks working.
  function render() {
    const route = location.hash.slice(1);
    const slug = route.split("/")[0];
    const key = slug === "team" ? "group" : slug;
    const page = pages.find((item) => item.id === key) || document.getElementById("about");
    const index = panels.findIndex((panel) => panel.id === route);
    const initial = !activePage;
    const changed = activePage !== page;
    toggleMenu(false);
    if (changed) {
      activePage = page;
      pages.forEach((item) => (item.hidden = item !== page));
      intro.hidden = !!page.querySelector(".cv-mast");
      site.querySelectorAll(".scene.lit").forEach((scene) => scene.classList.remove("lit"));
      site.querySelectorAll(".bar nav a, .bar .contact").forEach((link) => {
        if (link.hash === "#" + page.id) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      });
      const heading = document.getElementById(page.getAttribute("aria-labelledby"));
      document.title =
        "Sownak Bose | " + (page.id === "about" ? "Computational Cosmology" : heading.textContent);
      if (!initial) {
        if (!nav.contains(document.activeElement) || narrow.matches) heading.focus({ preventScroll: true });
        animate(
          page.querySelector(".section-content"),
          [
            { opacity: 0, transform: "translateY(9px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          390,
        );
        status.textContent = heading.textContent;
      }
      window.scrollTo(0, 0);
    }
    if (changed || activeTopic !== index) showTopic(index, changed);
  }

  // Moving through topics replaces the detail entry, so Back returns to the grid.
  function navigate(hash, replace = false) {
    const url = hash === "#about" ? location.pathname + location.search : hash;
    const fromGrid =
      hash.startsWith("#research/") && (replace ? !!history.state?.fromGrid : location.hash === "#research");
    history[replace ? "replaceState" : "pushState"]({ fromGrid }, "", url);
    render();
  }

  site.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (
      !link ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.shiftKey
    )
      return;
    event.preventDefault();
    if (link.hash === "#content") {
      document.getElementById("content").focus();
      return;
    }
    if (link.hash === location.hash || (!location.hash && link.hash === "#about")) {
      toggleMenu(false);
      window.scrollTo(0, 0);
      if (narrow.matches) menu.focus({ preventScroll: true });
      return;
    }
    navigate(link.hash);
  });

  function closeReader() {
    if (activeTopic < 0) return;
    if (history.state?.fromGrid) history.back();
    else navigate("#research", true);
  }
  function step(direction) {
    const index = (activeTopic + direction + panels.length) % panels.length;
    navigate(tiles[index].hash, true);
  }
  close.addEventListener("click", closeReader);
  reader.querySelectorAll("[data-step]").forEach((button) => {
    button.addEventListener("click", () => step(Number(button.dataset.step)));
  });
  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === "Escape") {
      if (nav.classList.contains("open")) {
        toggleMenu(false);
        menu.focus();
      } else closeReader();
    }
    if (activeTopic < 0 || !reader.contains(event.target)) return;
    if (!["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    if (event.target.closest("a")) close.focus({ preventScroll: true });
    step(["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : -1);
  });
  window.addEventListener("hashchange", render);

  grid.addEventListener("pointermove", (event) => {
    const tile = event.target.closest(".tile");
    if (!tile || event.pointerType !== "mouse" || reduced.matches) return;
    const rect = tile.getBoundingClientRect();
    tile.style.setProperty("--mx", ((event.clientX - rect.left) * 100) / rect.width + "%");
    tile.style.setProperty("--my", ((event.clientY - rect.top) * 100) / rect.height + "%");
  });

  // Lighten the existing filaments without intercepting clicks or scrolling.
  site.querySelectorAll(".scene").forEach((scene) => {
    const banner = scene.closest(".intro,.cv-mast");
    const fade = () => scene.classList.remove("lit");
    const reveal = (event) => {
      if (reduced.matches) return;
      const bounds = scene.getBoundingClientRect();
      const x = event.clientX - bounds.left,
        y = event.clientY - bounds.top;
      if (x < 0 || x > bounds.width || y < 0 || y > bounds.height) return fade();
      scene.style.setProperty("--web-x", x + "px");
      scene.style.setProperty("--web-y", y + "px");
      scene.classList.add("lit");
    };
    banner.addEventListener("pointerdown", reveal);
    banner.addEventListener("pointermove", reveal);
    banner.addEventListener("pointerleave", fade);
    banner.addEventListener("pointercancel", fade);
    banner.addEventListener("pointerup", (event) => {
      if (event.pointerType !== "mouse") fade();
    });
    reduced.addEventListener("change", fade);
  });

  site.classList.add("enhanced");
  render();
})();
