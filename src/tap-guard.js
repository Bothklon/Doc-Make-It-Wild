/**
 * Tap guard: when a tap swaps the screen, the second half of a double tap must not press
 * whatever new button landed under the finger. Keyboard and script clicks pass untouched.
 */

export const TAP_GUARD_MS = 450;
export const TAP_GUARD_MAX_MS = 1200;
export const TAP_GUARD_RADIUS = 48;

/** Pure rule, kept apart from the page so it can be tested. */
export function createTapRule() {
  let last = null;
  let armed = null;
  return {
    arm(now) {
      armed = last ? { x: last.x, y: last.y, since: now, until: now + TAP_GUARD_MS } : null;
    },
    /** True when this press belongs to the tap that already changed the screen. */
    press(x, y, now) {
      if (armed && now < armed.until && Math.hypot(x - armed.x, y - armed.y) <= TAP_GUARD_RADIUS) {
        armed.until = Math.min(now + TAP_GUARD_MS, armed.since + TAP_GUARD_MAX_MS);
        return true;
      }
      // A tap elsewhere is a real choice, so coming back is one too
      armed = null;
      last = { x, y };
      return false;
    },
  };
}

export function mountTapGuard(target) {
  const rule = createTapRule();
  let swallowClick = false;
  const stop = (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  target.addEventListener('pointerdown', (e) => {
    if (!e.isTrusted || e.isPrimary === false) return;
    swallowClick = rule.press(e.clientX, e.clientY, performance.now());
    if (swallowClick) stop(e);
  }, true);
  target.addEventListener('click', (e) => {
    if (!e.isTrusted || e.detail === 0 || !swallowClick) return;
    swallowClick = false;
    stop(e);
  }, true);
  return { arm: () => rule.arm(performance.now()) };
}
