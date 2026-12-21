/**
 * @author: @dorianbaffier
 * @description: Scroll Index
 * @version: 1.0.0
 * @date: 2026-10-15
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */


// Adapted: plain DOM, no React; only the accessible tick state function.
/** Marks each tick ahead, current or passed, and keeps one tab stop. */
export function markTicks(ticks, active) {
  ticks.forEach((tick, i) => {
    if (!tick) {
      return;
    }
    // The section being read is marked apart from the ones passed.
    let state = "ahead";
    if (i === active) {
      state = "current";
    } else if (i < active) {
      state = "passed";
    }
    tick.dataset.state = state;
    // One tab stop for the whole rail, on the section being read; the arrow
    // keys move between the rest.
    tick.tabIndex = i === Math.max(active, 0) ? 0 : -1;
    if (i === active) {
      tick.setAttribute("aria-current", "location");
    } else {
      tick.removeAttribute("aria-current");
    }
  });
}

