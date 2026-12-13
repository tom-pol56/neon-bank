/*
 * Palette: primitives → semantic roles for the light and dark themes, and the rules every pair must pass.
 *
 * The colour roles, from my NEON BANK design system in Figma:
 *   lavender  — the action colour: primary buttons, checked controls, selected items;
 *   lime      — the brand accent and «done / valid»: field icons, caret, links, progress, step marks, a valid field;
 *   white     — focus (an active field, keyboard focus); near-black in the light theme;
 *   grey      — default and tags; red — error; blue — information; green — success status.
 * The client app opens dark, the back-office light; both themes exist everywhere. The dark theme follows the mockups
 * value for value; the light theme is derived (the mockups have none).
 *
 * Tiers (docs/architecture.md, section 3):
 *   primitives — ramps by hue (`lime.100`), never used by components directly;
 *   roles      — what a colour is for (`action.primary`, `text.secondary`), one value per theme;
 *   components — read roles (component.mjs).
 *
 * Every pair the interface draws is listed in PAIRS with its minimum; fills that must be told apart are in DISTINCT.
 * The build fails on any miss. A new role comes with its rows here, in the same change.
 */
import { oklch, over, contrast, deltaE } from './lib/color.mjs';

/* ---------- Primitives ---------- */

// Lightness of each step of a hue ramp. The same steps for every hue, so `x.700` means the same weight everywhere.
const RAMP_L = { 50: 0.975, 100: 0.945, 200: 0.9, 300: 0.85, 400: 0.78, 500: 0.7, 600: 0.61, 700: 0.52, 800: 0.43, 900: 0.34, 950: 0.27 };

// Chroma peaks at `lPeak` and falls off towards white and black; sRGB clamps what remains out of gamut.
// `exact` pins steps to the mockups' values (`{ 100: '#F2FF53' }` as OKLCH), so the brand colours are not approximations.
function ramp(hue, cPeak, lPeak, exact = {}) {
  return Object.fromEntries(
    Object.entries(RAMP_L).map(([step, l]) => {
      if (exact[step]) return [step, exact[step]];
      const k = Math.max(0.2, 1 - ((l - lPeak) / 0.6) ** 2);
      return [step, oklch(l, +(cPeak * k).toFixed(4), hue)];
    }),
  );
}

// Neutrals: pure grey, as in the mockups (#FFFFFF, #CCCCCC, #4D4D4D, #262626, #111111 are steps 0, 300, 700, 875, 950).
const NEUTRAL_L = {
  0: 1, 25: 0.985, 50: 0.97, 75: 0.955, 100: 0.935, 200: 0.9, 300: 0.845, 400: 0.76, 450: 0.71, 500: 0.68, 550: 0.62,
  600: 0.56, 650: 0.53, 700: 0.42, 750: 0.38, 800: 0.33, 850: 0.29, 875: 0.269, 900: 0.235, 925: 0.21, 950: 0.178, 975: 0.155,
};
const neutral = Object.fromEntries(Object.entries(NEUTRAL_L).map(([s, l]) => [s, oklch(l, 0, 0)]));

export const PRIMITIVES = {
  neutral,
  lime: ramp(114, 0.2, 0.95, { 100: oklch(0.961, 0.187, 113.6) }), // lime.100 = #F2FF53
  lavender: ramp(288, 0.11, 0.8, { 200: oklch(0.883, 0.06, 288.2) }), // lavender.200 = #D6D3FF; the other steps a touch richer
  dusk: { 800: oklch(0.332, 0.014, 285.6) }, // #35353D: the disabled button of the mockups
  blue: ramp(255, 0.16, 0.6, { 700: oklch(0.516, 0.163, 254.7) }), // blue.700 ≈ #0A66C2
  green: ramp(153, 0.17, 0.72, { 500: oklch(0.679, 0.173, 152.8) }), // green.500 = #0DB561
  amber: ramp(75, 0.17, 0.82),
  red: ramp(30, 0.2, 0.6),
  // The four gradients of the mockups' round actions (colours page, «gradients»), exact.
  pastel: {
    'pink': oklch(0.787, 0.15, 311.6), // #D99CFF
    'pink-light': oklch(0.908, 0.068, 336.2), // #FFD0F2
    'violet': oklch(0.77, 0.144, 303.2), // #C79CFF
    'violet-blue': oklch(0.805, 0.098, 263.8), // #9FBFFF
    'mint': oklch(0.923, 0.125, 156.3), // #9CFFC3
    'mint-blue': oklch(0.865, 0.079, 234), // #9FDCFF
    // The pale shapes on the mockups' card, sampled from the frame at 1×.
    'lime-mist': oklch(0.989, 0.044, 111.3), // #FCFFDD
    'blue-mist': oklch(0.899, 0.032, 249.6), // #CEE0F3
  },
  alpha: {
    'black-4': oklch(0, 0, 0, 0.04),
    'black-8': oklch(0, 0, 0, 0.08),
    'black-12': oklch(0, 0, 0, 0.12),
    'black-20': oklch(0, 0, 0, 0.2),
    'black-48': oklch(0, 0, 0, 0.48),
    'black-64': oklch(0, 0, 0, 0.64),
    'white-6': oklch(1, 0, 0, 0.06),
    'white-10': oklch(1, 0, 0, 0.1),
    // The background lines of the mockups: the text colour at 40 %.
    'black-40': oklch(NEUTRAL_L[950], 0, 0, 0.4),
    'white-40': oklch(1, 0, 0, 0.4),
    // The client's frosted blocks at 80 %: light, the card's white; dark, the card's grey 5 % darker
    // (the blocks read as plain opaque cards). Light keeps white: a darker block would sink
    // below its near-white page.
    'white-80': oklch(1, 0, 0, 0.8),
    'glass-dark-80': oklch(NEUTRAL_L[900] * 0.95, 0, 0, 0.8),
  },
};

// The result mark's two waves: the centre's own colour at 24 % and 10 %, as the mockups' grey rings
// (#4D4D4D, #262626 on #111111) read as white at about those strengths; tinted so a wave follows the outcome.
for (const [name, color] of [['lime-100', PRIMITIVES.lime[100]], ['lavender-200', PRIMITIVES.lavender[200]], ['lavender-400', PRIMITIVES.lavender[400]], ['red-400', PRIMITIVES.red[400]], ['red-700', PRIMITIVES.red[700]]])
  for (const a of [24, 10]) PRIMITIVES.alpha[`${name}-${a}`] = { ...color, alpha: a / 100 };

/* ---------- Roles: [role, light, dark, what it is for] ---------- */

export const ROLES = [
  // Surfaces: page → panel → card → block inside a card. A child never has its parent's fill.
  ['surface.page', 'neutral.25', 'neutral.950', 'Page, level 0 (dark: #111111)'],
  ['surface.panel', 'neutral.75', 'neutral.925', 'Panel or side area, level 1'],
  ['surface.card', 'neutral.0', 'neutral.900', 'Card, level 2'],
  ['surface.inset', 'neutral.50', 'neutral.850', 'Block inside a card, level 3'],
  ['surface.popover', 'neutral.0', 'neutral.850', 'Menus, dialogs, sheets; in dark one step above the card'],
  ['surface.field', 'neutral.0', 'neutral.875', 'Input fill, the same on every layer (dark: #262626)'],
  ['surface.skeleton', 'neutral.100', 'neutral.800', 'Loading placeholder'],
  ['surface.overlay', 'alpha.black-48', 'alpha.black-64', 'Dims the page under a dialog or sheet'],
  // The client's blocks: a fill at 80 % over a blur (`blur.glass`), so the lines show through, blurred.
  ['surface.glass', 'alpha.white-80', 'alpha.glass-dark-80', 'Frosted block of the client app: a fill at 80 %, dark a step under the card'],
  ['decor.line', 'alpha.black-40', 'alpha.white-40', 'The background lines of the client app (decorative)'],

  // Borders. In dark a field at rest has a quiet 1 px edge, #4D4D4D, as in the mockups.
  ['border.subtle', 'neutral.100', 'neutral.850', 'Dividers and card hairlines; decorative, not checked'],
  ['border.input', 'neutral.550', 'neutral.700', 'Field edge at rest (light 3:1; dark #4D4D4D, quiet by design)'],
  ['border.control', 'neutral.550', 'neutral.600', 'Edge of an unchecked checkbox, radio or switch (3:1 in both themes)'],

  // Text ramp: primary → secondary → placeholder → disabled, each step visible.
  ['text.primary', 'neutral.950', 'neutral.0', 'Values, titles, body'],
  ['text.secondary', 'neutral.700', 'neutral.300', 'Labels, hints, secondary text (dark: #CCCCCC)'],
  ['text.placeholder', 'neutral.600', 'neutral.500', 'Placeholder in an empty field'],
  ['text.disabled', 'neutral.450', 'neutral.650', 'Disabled controls (WCAG-exempt, kept visible)'],

  // Action (lavender)
  ['action.primary', 'lavender.400', 'lavender.200', 'Primary button fill, checked control (dark: #D6D3FF; light: a richer step, the pale one faded on white)'],
  ['action.on-primary', 'neutral.950', 'neutral.950', 'Text and icons on the lavender fill'],
  ['action.selected', 'lavender.100', 'lavender.950', 'Selected item background'],
  ['action.disabled', 'neutral.75', 'dusk.800', 'Disabled button fill (dark: #35353D)'],
  ['action.secondary', 'neutral.0', 'neutral.875', 'Secondary button fill (dark: like a field)'],
  ['action.secondary-border', 'neutral.550', 'neutral.0', 'Secondary button edge (dark: white, so the button does not sink into the page)'],
  ['action.inverse', 'neutral.950', 'neutral.0', 'Pressed secondary button: the inverse fill (dark: white)'],
  ['action.on-inverse', 'neutral.0', 'neutral.950', 'Text on the inverse fill'],
  // A small button in a block's head or a row: it shared the tag's grey fill and ink and read as a
  // label. Its fill is a step off the tag's, and its text is the action's lavender: a tag is grey on grey, a button speaks
  // in the colour of acting. Light: the pale lavender fades on grey, so the ramp's dark step.
  ['action.tonal', 'neutral.75', 'neutral.800', 'Small tonal button fill: a step lighter than a tag'],
  ['action.on-tonal', 'lavender.800', 'lavender.300', 'Text on the tonal button: the action colour, one step richer than the primary fill so it is not taken for white'],

  // Brand accent and «done» (lime)
  ['brand.fill', 'lime.100', 'lime.100', 'Lime as a fill: progress, a done step, the success check (#F2FF53)'],
  ['brand.on-fill', 'neutral.950', 'neutral.950', 'Ink on the lime fill'],
  ['brand.strong', 'lime.800', 'lime.100', 'Lime as a line or text: links, field icons, caret, a valid field edge'],
  // A checked checkbox or radio is lime in the mockups. On white the pale lime would vanish, so light
  // takes the olive step of brand.strong with a white mark.
  ['control.checked', 'lime.800', 'lime.100', 'Checked checkbox or radio fill (dark: lime, as in the mockups)'],
  ['control.on-checked', 'neutral.0', 'neutral.950', 'Mark on a checked checkbox or radio'],
  ['control.thumb', 'neutral.0', 'neutral.0', 'Thumb of a switch: white in both themes, as in the mockups'],

  // A field whose value is accepted. Dark: lime, as in the mockups. Light: green, because a lime dark enough for 3:1
  // on white turns olive and reads like the near-black focus edge (review).
  ['valid.edge', 'green.700', 'lime.100', 'Edge of a field whose value is accepted'],

  // Focus: white in dark (an active field, keyboard focus), near-black in light.
  ['focus.ring', 'neutral.950', 'neutral.0', 'Active field edge and keyboard focus ring'],

  // States: washes laid over whatever fill is there. (The mockups have no hover; the back-office needs it.)
  // The result mark: a filled centre and two waves in its colour, each fainter (decorative, not checked).
  ['result.success-wave-near', 'alpha.lime-100-24', 'alpha.lime-100-24', 'Success mark, first wave (decorative)'],
  ['result.success-wave-far', 'alpha.lime-100-10', 'alpha.lime-100-10', 'Success mark, second wave (decorative)'],
  ['result.attention-wave-near', 'alpha.lavender-400-24', 'alpha.lavender-200-24', 'Asked-again mark, first wave (decorative)'],
  ['result.attention-wave-far', 'alpha.lavender-400-10', 'alpha.lavender-200-10', 'Asked-again mark, second wave (decorative)'],
  ['result.failed-wave-near', 'alpha.red-700-24', 'alpha.red-400-24', 'Rejected mark, first wave (decorative)'],
  ['result.failed-wave-far', 'alpha.red-700-10', 'alpha.red-400-10', 'Rejected mark, second wave (decorative)'],
  ['state.hover', 'alpha.black-4', 'alpha.white-6', 'Hover over a neutral surface'],
  ['state.pressed', 'alpha.black-8', 'alpha.white-10', 'Pressed over a neutral surface'],
  ['state.fill-hover', 'alpha.black-12', 'alpha.black-12', 'Hover over a coloured fill (buttons)'],
  ['state.fill-pressed', 'alpha.black-20', 'alpha.black-20', 'Pressed over a coloured fill'],

  // Destructive
  ['destructive.fill', 'red.700', 'red.400', 'Destructive button fill'],
  ['destructive.on-fill', 'neutral.0', 'neutral.950', 'Text on the destructive fill'],

  // Information (blue). Tags are neutral: a second green next to the success status would only blur it.
  ['info.text', 'blue.700', 'blue.300', 'Info text and icons (#0A66C2 in light)'],
  ['info.fill', 'blue.100', 'blue.900', 'Info badge and alert fill'],
  ['info.on-fill', 'blue.800', 'blue.200', 'Text on the info fill'],
  ['tag.fill', 'neutral.100', 'neutral.850', 'Tags and chips: neutral, they carry no meaning by colour'],
  ['tag.on-fill', 'neutral.950', 'neutral.0', 'Text on a tag'],

  // Status
  ['success.text', 'green.700', 'green.300', 'Success status text and icons'],
  ['success.fill', 'green.100', 'green.900', 'Success badge and alert fill'],
  ['success.on-fill', 'green.800', 'green.200', 'Text on the success fill'],
  ['warning.text', 'amber.700', 'amber.300', 'Warning text and icons'],
  ['warning.fill', 'amber.100', 'amber.900', 'Warning badge and alert fill'],
  ['warning.on-fill', 'amber.800', 'amber.200', 'Text on the warning fill'],
  ['error.text', 'red.700', 'red.400', 'Error text, invalid field edge'],
  ['error.fill', 'red.100', 'red.900', 'Error badge and alert fill'],
  ['error.on-fill', 'red.800', 'red.200', 'Text on the error fill'],

  // Money: credited and debited amounts. Were the success / error text's values; one step further from the ground
  // since the client's rows sit on glass over the lines and the lime spark.
  ['money.positive', 'green.800', 'green.300', 'Credited amount'],
  ['money.negative', 'red.800', 'red.300', 'Debited amount'],

  // The bank. The round actions keep the mockups' gradients in both themes, with dark ink.
  ['tile.add-from', 'pastel.mint', 'pastel.mint', 'Add Money action, gradient start (#9CFFC3)'],
  ['tile.add-to', 'pastel.mint-blue', 'pastel.mint-blue', 'Add Money action, gradient end (#9FDCFF)'],
  ['tile.send-from', 'pastel.pink', 'pastel.pink', 'Send action, gradient start (#D99CFF)'],
  ['tile.send-to', 'pastel.pink-light', 'pastel.pink-light', 'Send action, gradient end (#FFD0F2)'],
  ['tile.request-from', 'pastel.violet', 'pastel.violet', 'Request action, gradient start (#C79CFF, as the mockups draw Request)'],
  ['tile.request-to', 'pastel.violet-blue', 'pastel.violet-blue', 'Request action, gradient end (#9FBFFF)'],
  ['tile.ink', 'neutral.950', 'neutral.950', 'Icon on a round action'],
  // The bank card is a physical object: white with dark ink in both themes, as the mockups' card.
  ['card-face.bg', 'neutral.0', 'neutral.0', 'The bank card'],
  ['card-face.fg', 'neutral.950', 'neutral.950', 'Text on the card: number, balance'],
  ['card-face.muted', 'neutral.700', 'neutral.700', 'Quiet text on the card: «Balance», the expiry'],
  ['card-face.shape-a', 'pastel.lime-mist', 'pastel.lime-mist', 'The pale lime shape on the card (decorative)'],
  ['card-face.shape-b', 'pastel.blue-mist', 'pastel.blue-mist', 'The pale blue shape on the card (decorative)'],
  ['card-face.chip', 'neutral.200', 'neutral.200', 'The chip on the card; the frame of the number and the CVV on the Card tab'],
  ['card-face.chip-line', 'neutral.450', 'neutral.450', 'The contacts drawn on the chip (decorative)'],
  // A frozen card: the face turns the disabled grey, the ink stays readable.
  ['card-face.frozen', 'neutral.300', 'neutral.300', 'The face of a frozen card'],
];

/* ---------- Shadows (per theme; dark relies on hairlines, shadows do not read on dark) ---------- */

export const SHADOWS = {
  card: {
    light: '0 1px 2px oklch(0% 0 0 / 0.06), 0 0 0 1px oklch(0% 0 0 / 0.04)',
    dark: '0 0 0 1px oklch(100% 0 0 / 0.06)',
  },
  popover: {
    light: '0 12px 32px oklch(0% 0 0 / 0.12), 0 0 0 1px oklch(0% 0 0 / 0.05)',
    dark: '0 0 0 1px oklch(100% 0 0 / 0.08)',
  },
};

export const THEMES = ['light', 'dark'];

/* ---------- Resolution ---------- */

// Looked up live (not indexed once), so the self-test can break a role on purpose and see the checks fail.
const roleOf = (key) => ROLES.find(([role]) => role === key);

/** A primitive by its path (`lime.100`). */
export function primitive(path) {
  const [group, step] = path.split('.');
  const value = PRIMITIVES[group]?.[step];
  if (!value) throw new Error(`no primitive ${path}`);
  return value;
}

/** A role's colour in a theme. `a@b` is role a laid over role b (`state.hover@surface.card`), nests to the right. */
export function resolve(theme, key) {
  const at = key.indexOf('@');
  if (at > -1) return over(resolve(theme, key.slice(0, at)), resolve(theme, key.slice(at + 1)));
  const role = roleOf(key);
  if (!role) throw new Error(`no role ${key}`);
  return primitive(theme === 'light' ? role[1] : role[2]);
}

/* ---------- Rules ---------- */

const SURF = ['surface.page', 'surface.panel', 'surface.card', 'surface.inset', 'surface.popover'];
const on = (fg, min, what, grounds = SURF, themes) => grounds.map((g) => [fg, g, min, `${what} on ${g.split('.')[1]}`, themes]);
const STATUS = ['info', 'success', 'warning', 'error'];

// [foreground, ground, minimum, what, themes?]
export const PAIRS = [
  ...on('text.primary', 4.5, 'text', [...SURF, 'surface.field', 'action.selected', 'action.secondary', 'state.hover@surface.card', 'state.pressed@surface.card', 'state.hover@surface.popover']),
  ...on('text.secondary', 4.5, 'secondary text', [...SURF, 'surface.field', 'action.selected', 'state.hover@surface.card', 'state.hover@surface.popover']),
  ['text.placeholder', 'surface.field', 4.5, 'placeholder in a field'],
  ...on('text.disabled', 2.2, 'disabled text (exempt from WCAG, kept visible)', [...SURF, 'surface.field', 'action.disabled']),
  ['text.secondary', 'text.disabled', 1.6, 'disabled must not read as secondary text'],

  ...on('brand.strong', 4.5, 'link / lime text', [...SURF, 'surface.field', 'action.selected']),
  ...on('valid.edge', 3, 'valid field edge', ['surface.field', 'surface.page', 'surface.card']),
  ...on('focus.ring', 4.5, 'focus ring and active field edge', [...SURF, 'surface.field', 'action.selected']),
  ...on('border.input', 3, 'field edge at rest', [...SURF, 'surface.field'], ['light']),
  ...on('border.control', 3, 'checkbox / radio edge', [...SURF, 'surface.field']),
  ...on('action.secondary-border', 3, 'secondary button edge', SURF),
  ...on('error.text', 3, 'invalid field edge', ['surface.field', 'surface.page', 'surface.card']),

  ['action.on-primary', 'action.primary', 4.5, 'primary button'],
  ['action.on-primary', 'state.fill-hover@action.primary', 4.5, 'primary button, hover'],
  ['action.on-primary', 'state.fill-pressed@action.primary', 4.5, 'primary button, pressed'],
  ['text.primary', 'state.hover@action.secondary', 4.5, 'secondary button, hover'],
  ['action.on-inverse', 'action.inverse', 4.5, 'secondary button, pressed (inverse)'],
  ['action.on-tonal', 'action.tonal', 4.5, 'tonal button'],
  ['action.on-tonal', 'state.hover@action.tonal', 4.5, 'tonal button, hover'],
  ['action.on-tonal', 'state.pressed@action.tonal', 4.5, 'tonal button, pressed'],
  ['brand.on-fill', 'brand.fill', 4.5, 'ink on lime (success check, done step)'],
  ['control.on-checked', 'control.checked', 4.5, 'mark on a checked checkbox'],
  ...on('control.checked', 3, 'checked checkbox fill', [...SURF, 'surface.field']),
  ['control.thumb', 'border.control', 2, 'switch thumb on the off track'],
  ['destructive.on-fill', 'destructive.fill', 4.5, 'destructive button'],
  ['destructive.on-fill', 'state.fill-hover@destructive.fill', 4.5, 'destructive button, hover'],
  ['destructive.on-fill', 'state.fill-pressed@destructive.fill', 4.5, 'destructive button, pressed'],
  ...on('destructive.fill', 3, 'destructive button edge', ['surface.card', 'surface.popover']),

  ...STATUS.flatMap((s) => [
    ...on(`${s}.text`, 4.5, `${s} text`, SURF),
    [`${s}.on-fill`, `${s}.fill`, 4.5, `${s} badge`],
  ]),
  ['tag.on-fill', 'tag.fill', 4.5, 'tag / chip'],
  ...on('money.positive', 4.5, 'credited amount', ['surface.card', 'surface.inset', 'surface.panel']),
  ...on('money.negative', 4.5, 'debited amount', ['surface.card', 'surface.inset', 'surface.panel']),
  // Text on glass, as if the blur did nothing: over the page, over a line, over the full lime of the spark
  // that runs along it. The blur only makes the ground quieter than these.
  ...['text.primary', 'text.secondary', 'brand.strong', 'money.positive', 'money.negative'].flatMap((fg) =>
    ['surface.glass@surface.page', 'surface.glass@decor.line@surface.page', 'surface.glass@brand.strong@surface.page'].map((g) => [fg, g, 4.5, `${fg.split('.')[1]} on glass ${g.includes('decor') ? 'over a line' : g.includes('brand') ? 'over the spark' : 'over the page'}`])),
  // The bank
  ...['add', 'send', 'request'].flatMap((t) => [
    ['tile.ink', `tile.${t}-from`, 4.5, `${t} action icon, gradient start`],
    ['tile.ink', `tile.${t}-to`, 4.5, `${t} action icon, gradient end`],
  ]),
  // The card's eye: its ink on the chip grey, a control that must be seen (3:1 for a graphic).
  ['card-face.fg', 'card-face.chip', 3, "the card's eye on its chip"],
  // The Card tab: the full number and the CVV stand on the chip grey as text.
  ['card-face.fg', 'card-face.chip', 4.5, "the card's number and CVV on their frame"],
  ...['card-face.bg', 'card-face.shape-a', 'card-face.shape-b', 'card-face.frozen'].flatMap((g) => [
    ['card-face.fg', g, 4.5, `card text on ${g.split('.')[1]}`],
    ['card-face.muted', g, 4.5, `quiet card text on ${g.split('.')[1]}`],
  ]),
];

// [a, b, what, themes?, min?] — must differ by ≥ 1.06:1 by default (two fills that look the same are one fill);
// `{ deltaE: n }` compares perceived colour instead of luminance.
export const DISTINCT = [
  ['surface.panel', 'surface.page', 'panel vs page'],
  ['surface.card', 'surface.panel', 'card vs panel'],
  ['surface.inset', 'surface.card', 'inset vs card'],
  ['surface.popover', 'surface.card', 'pop-up vs card', ['dark']], // light: white on white, the shadow carries it
  // In dark the resting edge is quiet (#4D4D4D, about 1.7:1): the fill must still stand out by itself.
  ['surface.field', 'surface.page', 'field vs page (no edge in dark)', ['dark'], 1.2],
  ['surface.field', 'surface.panel', 'field vs panel (no edge in dark)', ['dark'], 1.15],
  ['surface.field', 'surface.card', 'field vs card (no edge in dark)', ['dark'], 1.08],
  ['surface.skeleton', 'surface.card', 'skeleton vs card'],
  ['surface.skeleton', 'surface.inset', 'skeleton vs inset'],
  ['state.hover@surface.card', 'surface.card', 'hover vs card'],
  ['state.pressed@surface.card', 'state.hover@surface.card', 'pressed vs hover on card'],
  ['state.hover@surface.popover', 'surface.popover', 'hover vs pop-up'],
  ['state.fill-hover@action.primary', 'action.primary', 'primary hover vs default'],
  ['state.fill-pressed@action.primary', 'state.fill-hover@action.primary', 'primary pressed vs hover'],
  ['state.fill-hover@destructive.fill', 'destructive.fill', 'destructive hover vs default'],
  ['action.inverse', 'action.secondary', 'pressed secondary vs default'],
  // The four field edges must be told apart at a glance: rest, active, valid, error.
  // Lime and white weigh the same, so these compare colour (ΔE2000 ≥ 20: clearly different at a glance), not luminance.
  ['valid.edge', 'focus.ring', 'valid edge vs active edge', undefined, { deltaE: 20 }],
  // White thumb on the lime track (the mockups' toggle): equal in luminance, told apart by hue — and by position.
  ['control.thumb', 'control.checked', 'switch thumb vs lime track', ['dark'], { deltaE: 20 }],
  ['valid.edge', 'border.input', 'valid edge vs resting edge', ['light'], { deltaE: 20 }],
  ['error.text', 'focus.ring', 'error edge vs active edge', undefined, { deltaE: 20 }],
  ['error.text', 'valid.edge', 'error edge vs valid edge', undefined, { deltaE: 20 }],
  ['action.selected', 'surface.card', 'selected item vs card'],
  ['action.selected', 'state.hover@surface.card', 'selected vs hovered item'],
  ['action.disabled', 'surface.card', 'disabled fill vs card'],
  ['action.disabled', 'action.primary', 'disabled vs enabled primary button'],
  ['surface.overlay@surface.card', 'surface.card', 'dimmed page vs page'],
  ['surface.popover', 'surface.overlay@surface.page', 'dialog vs dimmed page'],
  ...STATUS.map((s) => [`${s}.fill`, 'surface.card', `${s} fill vs card`]),
  ['tag.fill', 'surface.card', 'tag vs card'],
  // A tonal button and a tag sit side by side in the client: the fills are near, the ink tells them apart by hue.
  ['action.tonal', 'surface.card', 'tonal button vs card'],
  ['action.tonal', 'surface.glass@surface.page', 'tonal button vs glass block', ['dark']],
  ['action.on-tonal', 'tag.on-fill', 'tonal button text vs tag text', undefined, { deltaE: 20 }],
  // Light: white on near-white, as the card on the page; the card shadow carries it.
  ['surface.glass@surface.page', 'surface.page', 'glass block vs page', ['dark']],
  ['action.primary', 'surface.card', 'primary fill vs card', undefined, 1.6], // the largest coloured area must not fade into the page
  ['brand.fill', 'surface.card', 'lime fill vs card'],
  // The bank: the card and the actions stand out from the dark page; the shapes are seen on the card.
  ['card-face.bg', 'surface.page', 'bank card vs page', ['dark'], 3],
  ['card-face.shape-a', 'card-face.bg', 'lime shape vs card', undefined, { deltaE: 5 }],
  ['card-face.shape-b', 'card-face.bg', 'blue shape vs card', undefined, { deltaE: 5 }],
  ['card-face.chip', 'card-face.bg', 'chip vs card'],
  ['card-face.chip-line', 'card-face.chip', 'chip contacts vs chip'],
  ['card-face.frozen', 'card-face.bg', 'frozen card vs card in force', undefined, 1.4],
  ...['add', 'send', 'request'].map((t) => [`tile.${t}-from`, 'surface.page', `${t} action vs page`, ['dark'], 3]),
  ['action.disabled', 'surface.page', 'a locked action vs page', ['dark']],
];

// The text ramp must run in order: contrast is symmetric and would not notice two steps swapped.
const RAMP = ['text.primary', 'text.secondary', 'text.placeholder', 'text.disabled'];

export function checkPalette(checks) {
  const results = { light: [], dark: [] };
  for (const theme of THEMES) {
    for (const [fg, bg, min, what, only] of PAIRS) {
      if (only && !only.includes(theme)) continue;
      const ratio = contrast(resolve(theme, fg), resolve(theme, bg));
      const ok = ratio >= min;
      results[theme].push({ kind: 'pair', what, fg, bg, min, ratio, ok });
      checks.expect(`contrast · ${theme}`, what, ok, `${ratio.toFixed(2)} (min ${min})`);
    }
    for (const [a, b, what, only, min = 1.06] of DISTINCT) {
      if (only && !only.includes(theme)) continue;
      const byColour = typeof min === 'object';
      const value = byColour ? deltaE(resolve(theme, a), resolve(theme, b)) : contrast(resolve(theme, a), resolve(theme, b));
      const floor = byColour ? min.deltaE : min;
      const ok = value >= floor;
      const label = byColour ? `ΔE ${floor}` : floor;
      results[theme].push({ kind: 'distinct', what, fg: a, bg: b, min: label, ratio: value, ok });
      checks.expect(`distinct · ${theme}`, what, ok, `${value.toFixed(byColour ? 1 : 3)} (min ${label})`);
    }
    const page = resolve(theme, 'surface.page');
    const steps = RAMP.map((r) => contrast(resolve(theme, r), page));
    const inOrder = steps.every((v, i) => i === 0 || v < steps[i - 1]);
    checks.expect(`order · ${theme}`, 'text ramp primary → secondary → placeholder → disabled', inOrder, steps.map((v) => v.toFixed(2)).join(' → '));
    for (let i = 1; i < RAMP.length; i++) {
      const ratio = contrast(resolve(theme, RAMP[i - 1]), resolve(theme, RAMP[i]));
      checks.expect(`order · ${theme}`, `${RAMP[i - 1]} vs ${RAMP[i]} told apart`, ratio >= 1.4, `${ratio.toFixed(2)} (min 1.4)`);
    }
  }
  // Every role resolves in both themes (a missing primitive throws here, with its name).
  for (const [role] of ROLES) for (const theme of THEMES) resolve(theme, role);
  return results;
}
