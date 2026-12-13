// Scroll bars that show only while scrolling (design-v2.css): the scrolled
// element gets the class `scrolling`, removed shortly after the last scroll
// (dragging the bar scrolls too, so it stays while dragged).
const HIDE_MS = 900;
const timers = new WeakMap<Element, number>();

export function installAutoHideScroll() {
  document.addEventListener(
    'scroll',
    (e) => {
      const el = e.target;
      if (!(el instanceof Element)) return;
      el.classList.add('scrolling');
      window.clearTimeout(timers.get(el));
      timers.set(el, window.setTimeout(() => el.classList.remove('scrolling'), HIDE_MS));
    },
    true,
  );
}
