// iWave Digital: header, scroll animations and enquiry forms.
(() => {
  'use strict';

  // ---------- Header ----------
  // Switches the header from transparent to solid once the page scrolls.
  function initHeader() {
    const header = document.querySelector('[data-header]');
    if (!header) return;
    const update = () => header.classList.toggle('is-scrolled', window.scrollY > 40);
    update();
    window.addEventListener('scroll', update, { passive: true });
  }

  // ---------- Animations (GSAP + ScrollTrigger) ----------
  // Without JavaScript the page simply shows its final state. When the visitor's system asks for
  // reduced motion (Windows: Settings > Accessibility > Visual effects > Animation effects off), a gentle
  // set runs instead: soft fades and lighter parallax, with no slides, pinning or magnetic buttons.
  const { gsap, ScrollTrigger } = window;
  const REDUCED_STRENGTH = 0.6; // parallax strength under reduced motion, 0 turns it off
  const SCRUB = 0.5; // seconds the scroll-linked movement takes to catch up

  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // Wraps each word of [data-split] headings so they can rise into view.
  function splitWords() {
    document.querySelectorAll('[data-split]').forEach((el) => {
      if (el.querySelector('.word')) return;
      const text = el.textContent.trim();
      el.innerHTML = text
        .split(/\s+/)
        .map((w) => `<span class="word"><span>${esc(w)}</span></span>`)
        .join(' ');
    });
  }

  function heroIntro(calm) {
    const lines = gsap.utils.toArray('[data-hero-line]');
    const items = gsap.utils.toArray('[data-hero-item]');
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    if (calm) {
      tl.from([...lines, ...items], { opacity: 0, duration: 0.8, stagger: 0.08, clearProps: 'opacity' }, 0);
      return;
    }
    tl.from('[data-hero-photo] img', { scale: 1.12, duration: 1.8, clearProps: 'transform' }, 0);
    if (lines.length) tl.from(lines, { yPercent: 115, duration: 1.1, stagger: 0.12 }, 0.15);
    tl.from(items, { y: 28, opacity: 0, duration: 0.9, stagger: 0.1, clearProps: 'transform,opacity' }, lines.length ? 0.55 : 0.1);
  }

  // Fades targets up when the trigger enters. CSS transitions are paused meanwhile, because cards also
  // transition their transform for hover and the two would fight.
  function fadeUp(targets, trigger, y, start) {
    gsap.set(targets, { transition: 'none' });
    gsap.from(targets, {
      y,
      opacity: 0,
      duration: 0.9,
      ease: 'power3.out',
      stagger: 0.1,
      clearProps: 'transform,opacity,transition',
      scrollTrigger: { trigger, start, once: true },
    });
  }

  function reveals(calm) {
    gsap.utils.toArray('[data-reveal]').forEach((el) => fadeUp(el, el, calm ? 0 : 36, 'top 90%'));
    gsap.utils.toArray('[data-stagger]').forEach((group) => {
      const items = group.querySelectorAll('[data-stagger-item]');
      if (items.length) fadeUp(items, group, calm ? 0 : 48, 'top 85%');
    });
  }

  function headings(calm) {
    gsap.utils.toArray('[data-split]').forEach((el) => {
      if (calm) {
        fadeUp(el, el, 0, 'top 88%');
        return;
      }
      gsap.from(el.querySelectorAll('.word > span'), {
        yPercent: 115,
        duration: 0.9,
        ease: 'power3.out',
        stagger: 0.025,
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      });
    });
  }

  // Statistics count up from zero the first time they are seen.
  function counters() {
    gsap.utils.toArray('[data-count]').forEach((el) => {
      gsap.from(el, { textContent: 0, duration: 1.6, ease: 'power2.out', snap: { textContent: 1 }, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });
  }

  // Hero: the photo scrolls away slower than the page while the text drifts and fades, which gives depth.
  function heroParallax(strength) {
    document.querySelectorAll('.hero, .page-hero').forEach((hero) => {
      gsap
        .timeline({ defaults: { ease: 'none', duration: 1 }, scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: SCRUB } })
        .to(hero.querySelector('[data-hero-photo]'), { yPercent: 32 * strength }, 0)
        .to(hero.querySelector('[data-hero-content]'), { y: 110 * strength, opacity: 0.15 }, 0);
    });
  }

  // Images: each layer sits oversized inside its clipped frame (its parent) and pans against the scroll.
  // data-parallax-img is the travel in percent of the frame height each way. The overscan covers the travel.
  function imageParallax(strength) {
    gsap.utils.toArray('[data-parallax-img]').forEach((el) => {
      const amp = (parseFloat(el.dataset.parallaxImg) || 8) * strength;
      gsap.fromTo(el, { yPercent: -amp, scale: 1.02 + amp / 50 }, { yPercent: amp, scale: 1.02 + amp / 50, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: SCRUB } });
    });
  }

  // Dark sections open up from rounded, inset edges as they scroll into view.
  function transitions() {
    gsap.utils.toArray('[data-transition]').forEach((el) => {
      gsap.fromTo(
        el,
        { clipPath: 'inset(5% 3% 0% 3% round 48px 48px 0px 0px)' },
        {
          clipPath: 'inset(0% 0% 0% 0% round 0px 0px 0px 0px)',
          ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 35%', scrub: true },
        },
      );
    });
  }

  function magnetic(signal) {
    if (!window.matchMedia('(hover: hover)').matches) return;
    document.querySelectorAll('[data-magnetic]').forEach((el) => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
      el.addEventListener(
        'pointermove',
        (e) => {
          const r = el.getBoundingClientRect();
          xTo((e.clientX - (r.left + r.width / 2)) * 0.22);
          yTo((e.clientY - (r.top + r.height / 2)) * 0.22);
        },
        { signal },
      );
      el.addEventListener(
        'pointerleave',
        () => {
          xTo(0);
          yTo(0);
        },
        { signal },
      );
    });
  }

  // Pins the projects section and moves its cards sideways as the visitor scrolls (desktop only).
  // refreshPriority makes the pin measure first, so triggers further down the page include its spacing.
  function horizontalScroll() {
    const section = document.querySelector('[data-projects]');
    if (!section) return;
    const track = section.querySelector('[data-hscroll-track]');
    const viewport = track.parentElement;
    section.classList.add('is-pinned');
    const dist = () => Math.max(0, track.scrollWidth + parseFloat(getComputedStyle(viewport).paddingLeft) - viewport.clientWidth);
    gsap.to(track, {
      x: () => -dist(),
      ease: 'none',
      scrollTrigger: { trigger: section, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: SCRUB, invalidateOnRefresh: true, anticipatePin: 1, refreshPriority: 1 },
    });
  }

  function initAnimations() {
    if (!gsap || !ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);

    gsap.matchMedia().add(
      {
        calm: '(prefers-reduced-motion: reduce)',
        mobile: '(max-width: 991.98px)',
        desktop: '(min-width: 992px)',
      },
      (ctx) => {
        const { calm, desktop } = ctx.conditions;
        const strength = (desktop ? 1 : 0.7) * (calm ? REDUCED_STRENGTH : 1);
        const listeners = new AbortController();
        if (!calm) splitWords();
        heroIntro(calm);
        heroParallax(strength);
        reveals(calm);
        headings(calm);
        imageParallax(strength);
        if (!calm) {
          counters();
          transitions();
          magnetic(listeners.signal);
          if (desktop) horizontalScroll();
        }
        return () => {
          listeners.abort();
          document.querySelectorAll('.is-pinned').forEach((el) => el.classList.remove('is-pinned'));
        };
      },
    );

    // Web fonts change text heights, so measure again once they are ready.
    if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
  }

  // ---------- Forms ----------
  // Set data-endpoint on a form to POST it to a form service or backend. With no endpoint, the visitor's
  // email app opens with the message filled in. Required fields are checked by the browser.
  function initForms() {
    document.querySelectorAll('[data-form]').forEach((form) => {
      const status = form.querySelector('[data-form-status]');
      const setStatus = (msg, type) => {
        status.textContent = msg;
        status.className = 'form__status is-' + type;
      };
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const { endpoint, mailto, subject } = form.dataset;
        if (!endpoint) {
          const body = [...form.querySelectorAll('.form__control')].map((el) => el.labels[0].textContent.replace('*', '') + ': ' + (el.value || '-')).join('\n');
          window.location.href = 'mailto:' + mailto + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
          setStatus('Your email app should open with the message ready to send. If it does not, write to ' + mailto, 'success');
          return;
        }
        form.classList.add('is-sending');
        try {
          const res = await fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
          if (!res.ok) throw new Error('Request failed');
          form.reset();
          setStatus('Thank you. Your message has been sent.', 'success');
        } catch (err) {
          setStatus('Your message could not be sent. Please write to ' + mailto, 'error');
        } finally {
          form.classList.remove('is-sending');
        }
      });
    });
  }

  initHeader();
  initForms();
  initAnimations();
})();
