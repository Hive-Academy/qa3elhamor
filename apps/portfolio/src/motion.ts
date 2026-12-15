/**
 * Scroll and pointer effects. All of it is progressive enhancement: without this script, or
 * when the visitor asks for reduced motion, every element is simply shown in place.
 */

const REVEAL_TARGETS = [
  '.section-head',
  '.service-card',
  '.engagements-intro',
  '.engagement',
  '.project',
  '.process-title',
  '.process li',
  '.role',
  '.about-bio',
  '.contact-links',
  '.stack h3',
  '.skill-group',
  '.cta-inner > *',
].join(',');

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const scrollTimelines =
  typeof CSS !== 'undefined' && CSS.supports('animation-timeline: scroll()');

/** Elements fade and rise in as they enter the viewport, a few at a time in a short stagger. */
const setUpReveals = (root: HTMLElement): void => {
  const targets = [...document.querySelectorAll<HTMLElement>(REVEAL_TARGETS)];
  // Anything already on screen is shown at once, before the hidden state applies, so the first
  // view never flashes.
  for (const el of targets) {
    el.classList.add('reveal');
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) {
      el.classList.add('is-in');
    }
  }
  root.classList.add('motion');

  const observer = new IntersectionObserver(
    (entries) => {
      const entering = entries
        .filter((entry) => entry.isIntersecting)
        .map((entry) => entry.target as HTMLElement)
        .sort(
          (a, b) =>
            a.getBoundingClientRect().top - b.getBoundingClientRect().top ||
            a.getBoundingClientRect().left - b.getBoundingClientRect().left,
        );
      entering.forEach((el, index) => {
        el.style.setProperty('--reveal-delay', `${Math.min(index, 6) * 90}ms`);
        el.classList.add('is-in');
        observer.unobserve(el);
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  );
  for (const el of targets) {
    if (!el.classList.contains('is-in')) observer.observe(el);
  }
};

/** The hero's proof figures count up once, keeping any prefix and suffix such as "~" or "K+". */
const setUpCounters = (): void => {
  for (const el of document.querySelectorAll<HTMLElement>('[data-count]')) {
    const match = /^(\D*)(\d+)(.*)$/.exec(el.textContent ?? '');
    if (match === null) continue;
    const [, prefix = '', digits = '0', suffix = ''] = match;
    const target = Number(digits);
    if (target < 3) continue;
    const start = performance.now();
    const duration = 1400;
    el.classList.add('is-counting');
    const tick = (now: number): void => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - (1 - progress) ** 4;
      el.textContent = `${prefix}${Math.round(target * eased)}${suffix}`;
      if (progress < 1) requestAnimationFrame(tick);
      else el.classList.remove('is-counting');
    };
    requestAnimationFrame(tick);
  }
};

/**
 * The reading-progress bar and the experience timeline's fill. Browsers with CSS scroll-driven
 * animations do this in the stylesheet; this is the fallback for the rest.
 */
const setUpScrollFallback = (): void => {
  const progress = document.querySelector<HTMLElement>('[data-progress]');
  const timeline = document.querySelector<HTMLElement>('.timeline');
  let queued = false;
  const update = (): void => {
    queued = false;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress?.style.setProperty(
      '--progress',
      String(max > 0 ? window.scrollY / max : 0),
    );
    if (timeline) {
      const rect = timeline.getBoundingClientRect();
      const done =
        (window.innerHeight * 0.6 - rect.top) / Math.max(rect.height, 1);
      timeline.style.setProperty(
        '--timeline',
        String(Math.min(Math.max(done, 0), 1)),
      );
    }
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
  window.addEventListener('resize', update, { passive: true });
  update();
};

/** Marks the navigation link of the section being read. */
const setUpScrollSpy = (): void => {
  const links = new Map<string, HTMLAnchorElement>();
  for (const link of document.querySelectorAll<HTMLAnchorElement>(
    '[data-nav] a[href^="#"]',
  )) {
    links.set(link.hash.slice(1), link);
  }
  const visible = new Set<string>();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target.id);
        else visible.delete(entry.target.id);
      }
      const current = [...links.keys()].find((id) => visible.has(id));
      for (const [id, link] of links) {
        link.classList.toggle('is-active', id === current);
      }
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  for (const id of links.keys()) {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  }
};

/** The header steps aside while reading down and returns on the way up. */
const setUpHeader = (header: HTMLElement): void => {
  let last = window.scrollY;
  let queued = false;
  const update = (): void => {
    queued = false;
    const y = window.scrollY;
    const busy =
      header.classList.contains('menu-open') ||
      header.contains(document.activeElement);
    const hide = !busy && y > window.innerHeight * 0.8 && y > last + 4;
    if (hide) header.classList.add('is-hidden');
    else if (y < last - 4 || busy || y < window.innerHeight * 0.8) {
      header.classList.remove('is-hidden');
    }
    last = y;
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
  header.addEventListener('focusin', () =>
    header.classList.remove('is-hidden'),
  );
};

/** A soft light follows the pointer across cards, and primary buttons lean towards it. */
const setUpPointer = (): void => {
  for (const card of document.querySelectorAll<HTMLElement>(
    '.service-card, .process li',
  )) {
    card.classList.add('has-spotlight');
    card.addEventListener('pointermove', (event) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
      card.style.setProperty('--my', `${event.clientY - rect.top}px`);
    });
  }
  for (const button of document.querySelectorAll<HTMLElement>('.btn-primary')) {
    button.addEventListener('pointermove', (event) => {
      const rect = button.getBoundingClientRect();
      const x = (event.clientX - rect.left - rect.width / 2) / rect.width;
      const y = (event.clientY - rect.top - rect.height / 2) / rect.height;
      button.style.setProperty('--tx', `${(x * 8).toFixed(2)}px`);
      button.style.setProperty('--ty', `${(y * 6).toFixed(2)}px`);
    });
    button.addEventListener('pointerleave', () => {
      button.style.setProperty('--tx', '0px');
      button.style.setProperty('--ty', '0px');
    });
  }
};

export const setUpMotion = (header: HTMLElement | null): void => {
  // Scroll-driven CSS runs only when motion is welcome, so the fallback covers the rest.
  if (!scrollTimelines || reducedMotion.matches) setUpScrollFallback();
  setUpScrollSpy();
  if (reducedMotion.matches) return;
  const root = document.documentElement;
  setUpReveals(root);
  setUpCounters();
  if (header) setUpHeader(header);
  if (finePointer.matches) setUpPointer();
};
