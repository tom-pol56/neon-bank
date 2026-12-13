/*
 * Shape: control sizes, spacing, radii, by density.
 *
 * Three densities, each designed whole (own heights, paddings, gaps and radii), set by a block with `data-density`:
 *   s — dense back-office blocks: filter bars, table toolbars, controls inside table rows;
 *   m — the back-office default;
 *   l — touch: the client app (44 px is the smallest comfortable touch target).
 * Everything is a multiple of 4. Buttons and chips are pills (`radius.full`, the brand shape of the mockups);
 * fields, cards and menus are not.
 */

// [token, what it is for, s, m, l] in px
export const DENSITY = [
  ['control-h', 'Height of buttons, and of fields that sit in one row with a button', 32, 40, 48],
  // Taller than control-h in M and L: a floating label and the value need two lines inside (chosen
  // after comparing 48 and 56 on the forms). In S fields take their label outside, so they match buttons.
  ['field-h', 'Height of fields and selects', 32, 48, 56],
  ['control-px', 'Side padding of a text button', 12, 16, 24],
  ['field-px', 'Side padding inside a field', 8, 12, 16],
  ['page-px', 'Side padding of a screen or page', 16, 20, 24],
  ['block-p', 'Padding of a card or block, the same on every side', 12, 16, 20],
  ['section-gap', 'Between cards, blocks and columns', 12, 16, 20],
  ['stack-gap', 'Between the fields of a form', 8, 12, 16],
  // L as in the mockups' touch fields and code cells (8), the same as M.
  ['radius-control', 'Radius of fields, selects, menu items', 4, 8, 8],
  ['option-p', 'Padding of an option card, task card and outlined card', 8, 12, 16],
  ['option-icon', 'Icon of an option or task card', 24, 32, 40],
  // A switch follows the density; L is the mockups' toggle. The thumb has 2 px around it.
  ['switch-h', 'Switch height', 20, 24, 32],
  ['switch-w', 'Switch width', 36, 44, 52],
  ['switch-knob', 'Switch thumb size (its colour is switch.thumb)', 16, 20, 28],
  ['radius-block', 'Radius of cards, panels, dialogs, sheets', 8, 12, 16],
];
export const DENSITIES = ['s', 'm', 'l'];
// Rows that may keep one value across two neighbouring densities (still never smaller in a looser one): the mockups'
// touch fields are rounded like the back-office ones.
const MAY_REPEAT = ['radius-control'];
export const DENSITY_USE = {
  s: 'Dense back-office blocks: filter bars, table toolbars, controls inside table rows',
  m: 'Back-office default',
  l: 'Touch: the client app',
};

// Fixed radii (not by density)
export const RADIUS = [
  ['sm', 4, 'Checkbox, small marks'],
  ['full', 9999, 'Buttons, chips, avatars, switches: the brand pill'],
];

// Motion: times in ms and curves. `camera` is the mockups' prototype: Smart Animate, 1.6 s, ease out.
export const MOTION = { fast: 160, base: 320, slow: 640, camera: 1600 };
export const EASE = { out: 'cubic-bezier(0.22, 1, 0.36, 1)', spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)', camera: 'cubic-bezier(0, 0, 0.58, 1)' };

// Spacing steps (Tailwind's 4 px step: gap-N = N × 4). Whole steps only.
export const SPACE = [0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80];

// Icon sizes (Lucide)
export const ICON = [12, 16, 20, 24];

// Edge widths. Buttons carry a 2 px edge: at 1 px the outline of a pill read as too thin.
export const BORDER = { field: 1, button: 2 };

// Floating label inside a field (densities M and L): a 12/16 caption above the value, the value in a 20 px line box,
// a fixed gap between them; what is left of the field height is split evenly above and below.
export const FIELD_FLOAT = { label: 16, gap: 4, value: 20 };

// Backdrop blur: behind the client's glass blocks, so a 1 px background line spreads to a faint
// shimmer. On the 4 px grid like every size. At 16 no blur is seen at all,
// the lines only dim.
export const BLUR = { glass: 64 };

// Keyboard focus: a 3 px ring 2 px off the control, so it reads on any fill and never merges with a border.
export const FOCUS = { width: 3, offset: 2 };

const row = (k) => DENSITY.find(([t]) => t === k);
const at = (k, d) => row(k)[2 + DENSITIES.indexOf(d)];

export function checkShape(checks) {
  const g = 'shape';
  for (const [k, , ...values] of DENSITY) {
    values.forEach((v, i) => checks.expect(g, `${k} ${DENSITIES[i]} on the 4 px grid`, v % 4 === 0, `${v}`));
    if (MAY_REPEAT.includes(k)) checks.expect(g, `${k}: s ≤ m ≤ l and s < l`, values[0] <= values[1] && values[1] <= values[2] && values[0] < values[2], values.join(' ≤ '));
    else checks.expect(g, `${k}: s < m < l (each density designed, not copied)`, values[0] < values[1] && values[1] < values[2], values.join(' < '));
  }
  checks.expect(g, 'control-h s ≥ 24 (WCAG 2.5.8 target size)', at('control-h', 's') >= 24, `${at('control-h', 's')}`);
  checks.expect(g, 'control-h l ≥ 44 (touch target)', at('control-h', 'l') >= 44, `${at('control-h', 'l')}`);
  for (const d of DENSITIES) {
    const h = at('control-h', d), rc = at('radius-control', d), rb = at('radius-block', d);
    checks.expect(g, `radius-control ${d} ≤ ⅓ of control height (a field is not a pill)`, rc <= h / 3, `${rc} ≤ ${(h / 3).toFixed(1)}`);
    checks.expect(g, `radius-block ${d} > radius-control (a card is rounder than its controls)`, rb > rc, `${rb} > ${rc}`);
    checks.expect(g, `section-gap ${d} ≥ block-p (the gap between cards is not smaller than the padding inside)`, at('section-gap', d) >= at('block-p', d), `${at('section-gap', d)} ≥ ${at('block-p', d)}`);
    checks.expect(g, `stack-gap ${d} < section-gap (inside a group closer than to the neighbour)`, at('stack-gap', d) < at('section-gap', d), `${at('stack-gap', d)} < ${at('section-gap', d)}`);
  }
  // Floating label: what is left above and below, counted from the outer edge of the field (edge included).
  const floatEdge = (d) => (at('field-h', d) - 2 * BORDER.field - FIELD_FLOAT.label - FIELD_FLOAT.gap - FIELD_FLOAT.value) / 2 + BORDER.field;
  checks.expect(g, 'floating label: label-to-value gap ≥ 4 px', FIELD_FLOAT.gap >= 4, `${FIELD_FLOAT.gap}`);
  checks.expect(g, 'floating label L: ≥ 8 px above the label and below the value', floatEdge('l') >= 8, `${floatEdge('l')}`);
  checks.expect(g, 'floating label M: ≥ 4 px above the label and below the value', floatEdge('m') >= 4, `${floatEdge('m')}`);
  for (const d of DENSITIES) checks.expect(g, `field-h ${d} ≥ control-h (a field is never lower than a button)`, at('field-h', d) >= at('control-h', d), `${at('field-h', d)} ≥ ${at('control-h', d)}`);
  SPACE.forEach((v, i) => checks.expect(g, `space ${v} whole step of 4, in order`, v % 4 === 0 && (i === 0 || v > SPACE[i - 1]), `${v}`));
  RADIUS.forEach(([k, v]) => checks.expect(g, `radius-${k} on the 4 px grid`, v % 4 === 0 || v === 9999, `${v}`));
  ICON.forEach((v) => checks.expect(g, `icon ${v} on the 4 px grid`, v % 4 === 0, `${v}`));
  Object.entries(BLUR).forEach(([k, v]) => checks.expect(g, `blur-${k} on the 4 px grid`, v % 4 === 0 && v > 0, `${v}`));
  Object.entries(BORDER).forEach(([k, v]) => checks.expect(g, `border-${k} is a whole pixel from 1 to 2`, Number.isInteger(v) && v >= 1 && v <= 2, `${v}`));
  checks.expect(g, 'focus ring thicker than any edge (it must not read as one more border)', FOCUS.width > Math.max(...Object.values(BORDER)), `${FOCUS.width} > ${Math.max(...Object.values(BORDER))}`);
  checks.expect(g, 'focus ring ≥ 2 px thick with a gap (WCAG 2.4.13 focus appearance)', FOCUS.width >= 2 && FOCUS.offset >= 1, `${FOCUS.width} px, offset ${FOCUS.offset} px`);
}

export const densityValue = at;
