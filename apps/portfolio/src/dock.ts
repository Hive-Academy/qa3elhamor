/**
 * The floating contact bar: shown once the hero has scrolled away, hidden again when the
 * contact section or the footer is on screen (they already offer the same actions), and its
 * copy button puts the email address on the clipboard.
 */
export const setUpDock = (): void => {
  const dock = document.querySelector<HTMLElement>('[data-dock]');
  if (!dock) return;
  dock.hidden = false;

  const hero = document.querySelector('.hero');
  const endings = [
    document.querySelector('#contact'),
    document.querySelector('.site-footer'),
  ].filter((element): element is Element => element !== null);

  let heroInView = true;
  const endingsInView = new Set<Element>();
  const update = (): void => {
    const visible = !heroInView && endingsInView.size === 0;
    dock.classList.toggle('is-visible', visible);
    dock.inert = !visible;
  };

  if ('IntersectionObserver' in window && hero) {
    new IntersectionObserver(([entry]) => {
      heroInView = entry?.isIntersecting ?? false;
      update();
    }).observe(hero);
    const endObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) endingsInView.add(entry.target);
        else endingsInView.delete(entry.target);
      }
      update();
    });
    endings.forEach((element) => endObserver.observe(element));
  } else {
    heroInView = false;
  }
  update();

  const copy = dock.querySelector<HTMLButtonElement>('[data-copy-email]');
  const status = dock.querySelector<HTMLElement>('[data-dock-status]');
  const email = copy?.dataset['copyEmail'];
  const copied = copy?.dataset['copied'] ?? '';
  if (!copy || !status || email === undefined) return;

  let timer: number | undefined;
  const say = (message: string): void => {
    status.textContent = message;
    dock.classList.add('has-status');
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      dock.classList.remove('has-status');
      status.textContent = '';
    }, 2400);
  };

  copy.addEventListener('click', () => {
    if (!navigator.clipboard) {
      window.location.href = `mailto:${email}`;
      return;
    }
    navigator.clipboard.writeText(email).then(
      () => say(copied),
      () => {
        window.location.href = `mailto:${email}`;
      },
    );
  });
};
