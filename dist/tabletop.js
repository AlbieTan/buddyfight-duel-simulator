/* Reserve the real command bar height: wrapped controls never cover a table rail.
   Presentation measurement only; no game state, commands or private card data. */
(function () {
 'use strict';
 if (typeof document === 'undefined' || !document.createElement || typeof render !== 'function') return;
 let observer, currentBar;
 const originalRender = render;
 function releaseCommandBar() {
  if (observer) observer.disconnect();
  observer = undefined;
  currentBar = undefined;
  document.body.style.removeProperty('--command-height');
 }
 function fitCommandBar() {
  if (observer) observer.disconnect();
  const bar = document.querySelector('.in-duel .actionbar');
  if (!bar) {
   releaseCommandBar();
   return;
  }
  currentBar = bar;
  const measure = () => {
   if (currentBar !== bar) return;
   const height = `${Math.ceil(bar.getBoundingClientRect().height)}px`;
   if (document.body.style.getPropertyValue('--command-height') !== height) document.body.style.setProperty('--command-height', height);
  };
  measure();
  if (typeof ResizeObserver !== 'undefined') {
   observer = new ResizeObserver(measure);
   observer.observe(bar);
  }
 }
 render = function (...args) {
  const result = originalRender.apply(this, args);
  fitCommandBar();
  return result;
 };
 if (typeof welcome === 'function') {
  const originalWelcome = welcome;
  welcome = function (...args) {
   releaseCommandBar();
   return originalWelcome.apply(this, args);
  };
 }
 fitCommandBar();
})();
