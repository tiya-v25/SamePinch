/**
 * Phone keyboards cover the page instead of shrinking it, and iOS also scrolls it. Keep two CSS
 * variables in step with the part you can really see, so the board always fits above the keys.
 */
export function followKeyboard() {
  const view = window.visualViewport;
  if (!view) return;
  const update = () => {
    const root = document.documentElement;
    root.style.setProperty('--seen-height', `${view.height}px`);
    root.style.setProperty('--seen-top', `${view.offsetTop}px`);
    root.classList.toggle('keyboard', view.height < 560 && view.width < 700);
  };
  view.addEventListener('resize', update);
  view.addEventListener('scroll', update);
  update();
}
