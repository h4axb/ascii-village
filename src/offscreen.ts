// What is far off the screen costs nothing: every canvas in the world is a
// layer of its own, which the browser hands to the compositor again on every
// frame, seen or not. An observer watches them all and hides those well
// outside the field (hidden, not removed: they keep their pixels and their
// place, so they are back at once). It follows the camera by itself, whatever
// moves it: walking, a zoom, a cinematic.
const MARGIN = '35%'; // of the field, on each side: back long before they are seen

type Told = (near: boolean) => void;
const told = new WeakMap<Element, Told | undefined>();
// one per field: it cuts off what is outside it, and a margin only counts
// round the element that does the cutting
const observers = new WeakMap<Element, IntersectionObserver>();
function observerOf(field: Element): IntersectionObserver {
  let io = observers.get(field);
  if (!io) {
    io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          (e.target as HTMLElement).style.visibility = e.isIntersecting ? '' : 'hidden';
          told.get(e.target)?.(e.isIntersecting);
        }
      },
      { root: field, rootMargin: MARGIN },
    );
    observers.set(field, io);
  }
  return io;
}

// returns how to stop
export function hideOffscreen(el: HTMLElement, onChange?: Told): () => void {
  const field = el.closest('.field');
  if (!field || typeof IntersectionObserver === 'undefined') {
    onChange?.(true);
    return () => {};
  }
  const io = observerOf(field);
  told.set(el, onChange);
  io.observe(el);
  return () => {
    io.unobserve(el);
    told.delete(el);
    el.style.visibility = '';
  };
}
