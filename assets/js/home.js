/* Nexwave Global homepage: GSAP + ScrollTrigger depth system, vanilla JS.
 *
 * Parallax here means layers moving at different rates, not elements fading in:
 *   data-speed="n"  the element travels against the page. n > 0 lags (reads as far away), n < 0 overtakes (reads as near).
 *                   Outside the hero the travel is n x 10% of the viewport height each way while the element crosses the screen.
 *                   Inside the hero it runs from rest to n x hero height as the hero scrolls away.
 *   data-pan="n"    an image pans inside its clipped .nx-frame, n percent of its height each way.
 *   data-drift="n"  in the hero, the word slides n percent of the viewport width as the hero scrolls away.
 *                   Elsewhere, a row loops endlessly on its own at about 4n px a second (sign gives direction),
 *                   independent of scrolling.
 *   data-depth="n"  hero planes also follow the pointer, n pixels at the edge of the screen.
 * Every movement except the looping rows is tied to the scroll position (scrub), so it stops when the visitor stops.
 */
(function () {
  "use strict";
  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SCRUB = 0.8; // seconds the layers take to catch up with the scroll: gives the movement weight

  /* Sticky header pill */
  var header = document.querySelector("[data-header]");
  function onScroll() { if (header) header.classList.toggle("is-stuck", window.scrollY > 24); }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* Services dropdown (keyboard and touch friendly) */
  var dd = document.querySelector(".nx-dd");
  var ddBtn = document.querySelector("[data-dd]");
  if (dd && ddBtn) {
    ddBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = dd.classList.toggle("is-open");
      ddBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("click", function (e) {
      if (!dd.contains(e.target)) { dd.classList.remove("is-open"); ddBtn.setAttribute("aria-expanded", "false"); }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { dd.classList.remove("is-open"); ddBtn.setAttribute("aria-expanded", "false"); }
    });
  }

  /* Services explorer */
  var explorer = document.querySelector("[data-explorer]");
  if (explorer) {
    var tabs = Array.prototype.slice.call(explorer.querySelectorAll("[data-svc]"));
    var panel = explorer.querySelector(".nx-explorer__panel");
    var pImg = explorer.querySelector("[data-panel-img]");
    var pTitle = explorer.querySelector("[data-panel-title]");
    var pText = explorer.querySelector("[data-panel-text]");
    var pLink = explorer.querySelector("[data-panel-link]");
    var timer;
    var select = function (tab, focus) {
      if (tab.classList.contains("is-active")) return;
      tabs.forEach(function (t) {
        var on = t === tab;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
      });
      if (focus) tab.focus();
      panel.classList.add("is-swap");
      clearTimeout(timer);
      timer = setTimeout(function () {
        pImg.src = "assets/img/" + tab.dataset.img + ".webp";
        pTitle.textContent = tab.dataset.title;
        pText.textContent = tab.dataset.text;
        pLink.href = tab.dataset.href;
        panel.classList.remove("is-swap");
      }, reduce ? 0 : 220);
    };
    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { select(tab); });
      if (window.matchMedia("(hover: hover) and (min-width: 992px)").matches) {
        tab.addEventListener("mouseenter", function () { select(tab); });
      }
      tab.addEventListener("keydown", function (e) {
        var next = null;
        if (e.key === "ArrowDown" || e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
        if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
        if (next) { e.preventDefault(); select(next, true); }
      });
    });
  }

  /* Without GSAP the page shows its resting state. With reduced motion (Windows: Settings > Accessibility >
   * Visual effects > Animation effects off) a calmer set runs: half-strength scroll-linked depth only, no
   * entrance slides, no pointer movement and no self-moving rows. */
  if (!gsap || !ScrollTrigger) {
    document.documentElement.classList.remove("js");
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  var hero = document.querySelector("[data-hero]");
  var num = function (el, attr, fallback) { var v = parseFloat(el.getAttribute(attr)); return isNaN(v) ? fallback : v; };

  /* ---------- Layer engines ---------- */

  function speedLayers(strength) {
    gsap.utils.toArray("[data-speed]").forEach(function (el) {
      var s = num(el, "data-speed", 0) * strength;
      if (!s) return;
      if (hero && hero.contains(el)) {
        gsap.fromTo(el, { y: 0 }, {
          y: function () { return s * hero.offsetHeight; },
          ease: "none",
          scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: SCRUB, invalidateOnRefresh: true }
        });
        return;
      }
      var amp = function () { return s * window.innerHeight * 0.1; };
      gsap.fromTo(el, { y: function () { return -amp(); } }, {
        y: function () { return amp(); },
        ease: "none",
        scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: SCRUB, invalidateOnRefresh: true }
      });
    });
  }

  function panLayers(strength) {
    gsap.utils.toArray("[data-pan]").forEach(function (img) {
      var a = Math.min(num(img, "data-pan", 8), 14) * strength;
      gsap.fromTo(img, { yPercent: -a }, {
        yPercent: a,
        ease: "none",
        scrollTrigger: { trigger: img.parentElement, start: "top bottom", end: "bottom top", scrub: SCRUB }
      });
    });
  }

  /* The big outlined word in the hero slides sideways as the hero scrolls away */
  function heroDrift(strength) {
    if (!hero) return;
    gsap.utils.toArray(hero.querySelectorAll("[data-drift]")).forEach(function (el) {
      var v = num(el, "data-drift", 0) * strength;
      gsap.fromTo(el, { x: 0 }, {
        x: function () { return v / 100 * window.innerWidth; },
        ease: "none",
        scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: SCRUB, invalidateOnRefresh: true }
      });
    });
  }

  /* Rows repeat their own content (at least once) so they can loop without ever showing an edge */
  function fillRow(row) {
    if (!row.dataset.unit) {
      row.dataset.unit = row.children.length;
      Array.prototype.slice.call(row.children).forEach(function (c) {
        var copy = c.cloneNode(true);
        copy.setAttribute("aria-hidden", "true");
        row.appendChild(copy);
      });
    }
    var n = parseInt(row.dataset.unit, 10);
    var guard = 0;
    while (row.scrollWidth < window.innerWidth * 2.2 && guard < 6) {
      for (var i = 0; i < n; i++) {
        var copy = row.children[i].cloneNode(true);
        copy.setAttribute("aria-hidden", "true");
        row.appendChild(copy);
      }
      guard++;
    }
    // width of one full set, gap included: where the first copy starts
    // sub-pixel measure (offsetLeft rounds), so the wrap lands on exactly the same picture
    return row.children[n].getBoundingClientRect().left - row.children[0].getBoundingClientRect().left;
  }

  /* Endless rows: each one glides at a constant speed in its own direction, all the time, whatever the scroll
   * is doing. The sign of data-drift gives the direction and its size the speed (about 4 px a second per unit).
   * The position is wrapped at the width of one full set of names, and the copies that follow are identical,
   * so the loop has no seam. Movement is time-based, so it runs at the same speed at any frame rate. */
  function rowLoops(scale) {
    var rows = gsap.utils.toArray("[data-drift]").filter(function (r) { return !(hero && hero.contains(r)); });
    if (!rows.length) return function () {};
    var state = rows.map(function (row) {
      var v = num(row, "data-drift", 0);
      return {
        row: row,
        dir: v < 0 ? -1 : 1,
        speed: Math.abs(v) * 4 * scale, // px per second
        unit: fillRow(row),
        pos: 0,
        set: gsap.quickSetter(row, "x", "px")
      };
    });
    var tick = function (time, dt) {
      var step = Math.min(dt, 100) / 1000; // after a background tab, carry on instead of leaping ahead
      state.forEach(function (s) {
        s.pos = gsap.utils.wrap(-s.unit, 0, s.pos + s.dir * s.speed * step);
        s.set(s.pos);
      });
    };
    // Text widths change when the web fonts arrive or the window resizes: measure the loop length again
    var onResize = function () { state.forEach(function (s) { s.unit = fillRow(s.row); s.pos = gsap.utils.wrap(-s.unit, 0, s.pos); }); };
    gsap.ticker.add(tick);
    window.addEventListener("resize", onResize);
    window.addEventListener("load", onResize);
    if (document.fonts) document.fonts.ready.then(onResize);
    return function () { gsap.ticker.remove(tick); window.removeEventListener("resize", onResize); window.removeEventListener("load", onResize); };
  }

  /* Hero planes lean toward the pointer, each by its own depth */
  function pointerDepth(signal) {
    if (!hero) return;
    var layers = gsap.utils.toArray(hero.querySelectorAll("[data-depth]")).map(function (el) {
      return {
        d: num(el, "data-depth", 0),
        x: gsap.quickTo(el, "x", { duration: 1.1, ease: "power3.out" }),
        y: gsap.quickTo(el, "y", { duration: 1.1, ease: "power3.out" })
      };
    });
    hero.addEventListener("pointermove", function (e) {
      var nx = (e.clientX / window.innerWidth) * 2 - 1;
      var ny = (e.clientY / window.innerHeight) * 2 - 1;
      layers.forEach(function (l) { l.x(nx * l.d); l.y(ny * l.d); });
    }, { signal: signal });
    hero.addEventListener("pointerleave", function () {
      layers.forEach(function (l) { l.x(0); l.y(0); });
    }, { signal: signal });
  }

  /* The footer sits a little higher and slides into place, so it seems to be uncovered by the page */
  function footerCurtain() {
    var inner = document.querySelector("[data-footer-inner]");
    if (!inner) return;
    gsap.fromTo(inner, { yPercent: -28 }, {
      yPercent: 0,
      ease: "none",
      scrollTrigger: { trigger: inner.parentElement, start: "top bottom", end: "bottom bottom", scrub: true }
    });
  }

  /* ---------- Entrances (kept light: the depth does the work) ---------- */

  function heroIntro() {
    var tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.fromTo(".nx-hero__bg-inner img", { scale: 1.16 }, { scale: 1.06, duration: 2.2, ease: "power2.out" }, 0)
      .fromTo("[data-hero-line]", { y: "105%" }, { y: "0%", duration: 1.1, stagger: 0.12 }, 0.15)
      .to("[data-hero-item]", { opacity: 1, duration: 1, stagger: 0.1 }, 0.6);
  }

  function reveals() {
    ScrollTrigger.batch("[data-reveal]", {
      start: "top 90%",
      once: true,
      onEnter: function (els) { gsap.to(els, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.08 }); }
    });
  }

  function counters() {
    document.querySelectorAll("[data-count]").forEach(function (el) {
      var end = parseInt(el.getAttribute("data-count"), 10);
      var obj = { v: 0 };
      el.textContent = "0";
      ScrollTrigger.create({
        trigger: el, start: "top 95%", once: true,
        onEnter: function () {
          gsap.to(obj, { v: end, duration: 1.8, ease: "power2.out", onUpdate: function () { el.textContent = Math.round(obj.v).toLocaleString("en-US"); } });
        }
      });
    });
  }

  // With reduced motion the CSS already shows text and headings in place, so the entrances are skipped.
  if (!reduce) {
    heroIntro();
    reveals();
    counters();
  }

  gsap.matchMedia().add(
    { desktop: "(min-width: 992px)", mobile: "(max-width: 991.98px)", fine: "(hover: hover) and (pointer: fine)", calm: "(prefers-reduced-motion: reduce)" },
    function (ctx) {
      var c = ctx.conditions;
      // smaller screens and reduced motion get a calmer version of the same depth
      var strength = (c.desktop ? 1 : 0.55) * (c.calm ? 0.5 : 1);
      var listeners = new AbortController();
      speedLayers(strength);
      panLayers(strength);
      heroDrift(strength);
      var stopRows = rowLoops(c.desktop ? 1 : 0.7);
      footerCurtain();
      if (c.desktop && c.fine && !c.calm) pointerDepth(listeners.signal);
      return function () { listeners.abort(); stopRows(); };
    }
  );

  /* Web fonts and late images change heights, so measure again once they settle */
  if (document.fonts) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  window.addEventListener("load", function () { ScrollTrigger.refresh(); });
})();
