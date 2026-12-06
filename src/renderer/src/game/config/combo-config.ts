/**
 * Master switch for the kill-streak feature. While false, no combo tracker is
 * created, the HUD meter never renders and result screens omit "best combo".
 */
export const COMBO_ENABLED: boolean = false;
/** A kill streak ends if no enemy dies within this window. */
export const COMBO_TIMEOUT_MS = 2400;
/** The HUD only shows the streak once it reaches this many kills. */
export const COMBO_MIN_DISPLAY_COUNT = 3;
