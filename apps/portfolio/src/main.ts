/**
 * Progressive enhancement only: the page is complete without this script. It adds the mobile
 * menu, the header's scrolled state, the scroll and pointer effects, and keeps the footer year
 * current.
 */
import '@fontsource-variable/inter';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource-variable/jetbrains-mono';
import { setUpCodeField } from './code-field.js';
import { setUpDock } from './dock.js';
import { setUpMotion } from './motion.js';

const header = document.querySelector<HTMLElement>('[data-header]');
const toggle = document.querySelector<HTMLButtonElement>('[data-nav-toggle]');
const nav = document.querySelector<HTMLElement>('[data-nav]');

const setMenu = (open: boolean): void => {
  toggle?.setAttribute('aria-expanded', String(open));
  header?.classList.toggle('menu-open', open);
};

toggle?.addEventListener('click', () =>
  setMenu(toggle.getAttribute('aria-expanded') !== 'true'),
);
nav?.addEventListener('click', (event) => {
  if ((event.target as Element | null)?.closest('a')) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (
    event.key === 'Escape' &&
    toggle?.getAttribute('aria-expanded') === 'true'
  ) {
    setMenu(false);
    toggle.focus();
  }
});

const onScroll = (): void => {
  header?.classList.toggle('scrolled', window.scrollY > 8);
};
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

const year = document.querySelector('[data-year]');
if (year) year.textContent = String(new Date().getFullYear());

setUpMotion(header);
setUpDock();
void setUpCodeField();
