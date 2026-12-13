/*
 * Component tokens: what a component reads. They point at roles (colour) and density tokens (shape), never at
 * primitives, so a theme or density switch reaches every component without touching it.
 */

// [token, role or shape token, what it is for]
export const COMPONENT_COLOR = [
  ['button.primary.bg', 'action.primary', 'Primary button fill (lavender)'],
  ['button.primary.fg', 'action.on-primary', 'Primary button text'],
  ['button.secondary.bg', 'action.secondary', 'Secondary button fill'],
  ['button.secondary.border', 'action.secondary-border', 'Secondary button edge'],
  ['button.secondary.fg', 'text.primary', 'Secondary button text'],
  ['button.secondary.bg-pressed', 'action.inverse', 'Secondary button, pressed: inverse fill'],
  ['button.secondary.fg-pressed', 'action.on-inverse', 'Secondary button, pressed: text'],
  ['button.destructive.bg', 'destructive.fill', 'Destructive button fill'],
  ['button.destructive.fg', 'destructive.on-fill', 'Destructive button text'],
  ['button.tonal.bg', 'action.tonal', 'Tonal button fill: a step off the tag'],
  ['button.tonal.fg', 'action.on-tonal', 'Tonal button text: the action colour, so it does not read as a tag'],
  ['button.disabled.bg', 'action.disabled', 'Disabled button fill'],
  ['button.disabled.fg', 'text.disabled', 'Disabled button text'],
  ['field.bg', 'surface.field', 'Field fill'],
  ['field.border', 'border.input', 'Field edge at rest'],
  ['field.border-focus', 'focus.ring', 'Field edge while active (white in dark)'],
  ['field.border-valid', 'valid.edge', 'Field edge when the value is accepted (lime in dark, green in light)'],
  ['field.border-error', 'error.text', 'Field edge when the value is wrong'],
  ['field.fg', 'text.primary', 'Field value'],
  // The placeholder names a field with an icon, so it reads as a label: #CCCCCC in the mockups.
  ['field.placeholder', 'text.secondary', 'Field placeholder (names a field with an icon)'],
  ['field.icon', 'brand.strong', 'Leading icon in a field (lime)'],
  ['field.caret', 'brand.strong', 'Text caret (lime)'],
  // A checkbox: field fill, lime when checked (the mockups' checkbox_icon). Its edge is the control edge, 3:1, not the
  // mockups' quiet one: the edge is all that shows an empty box.
  ['checkbox.bg', 'surface.field', 'Unchecked box fill'],
  ['checkbox.border', 'border.control', 'Unchecked box edge (3:1)'],
  ['checkbox.checked', 'control.checked', 'Checked box fill (lime)'],
  ['checkbox.mark', 'control.on-checked', 'Check mark on the fill'],
  ['progress.track', 'border.input', 'Progress track (#4D4D4D in dark, as under the password field)'],
  // A status mark is not a control: an empty one keeps the mockups' quiet ring. Done is the checked
  // colour, so it shows on white too (lime in dark, olive in light).
  ['mark.done', 'control.checked', 'Status mark, done'],
  ['mark.done-ink', 'control.on-checked', 'Check on a done mark'],
  ['mark.failed', 'destructive.fill', 'Status mark, failed'],
  ['mark.failed-ink', 'destructive.on-fill', 'Cross on a failed mark'],
  ['mark.pending', 'border.input', 'Status mark, not yet (a quiet ring)'],
  ['switch.track', 'border.control', 'Switch track, off'],
  ['switch.track-on', 'control.checked', 'Switch track, on (lime)'],
  ['switch.thumb', 'control.thumb', 'Switch thumb (white)'],
  ['choice.mark-border', 'border.control', 'Empty round mark of an option card, a radio (3:1)'],
  ['choice.border-checked', 'control.checked', 'Edge of a chosen option card or a done task card (lime)'],
  ['overlay', 'surface.overlay', 'Dims the page under a dialog'],
  ['popover.bg', 'surface.popover', 'Menus, select lists, dialogs'],
  ['focus.ring', 'focus.ring', 'Keyboard focus ring'],
  ['step.done', 'brand.fill', 'Completed step mark, progress fill (lime)'],
  ['step.done-mark', 'brand.on-fill', 'Ink on a completed step mark'],
  ['link.fg', 'brand.strong', 'Link text (lime)'],
  ['badge.info.bg', 'info.fill', 'Info badge fill'],
  ['badge.info.fg', 'info.on-fill', 'Info badge text'],
  ['badge.success.bg', 'success.fill', 'Success badge fill'],
  ['badge.success.fg', 'success.on-fill', 'Success badge text'],
  ['badge.warning.bg', 'warning.fill', 'Warning badge fill'],
  ['badge.warning.fg', 'warning.on-fill', 'Warning badge text'],
  ['badge.error.bg', 'error.fill', 'Error badge fill'],
  ['badge.error.fg', 'error.on-fill', 'Error badge text'],
];

export const COMPONENT_SHAPE = [
  ['button.height', 'control-h', 'Button height'],
  ['button.padding-x', 'control-px', 'Button side padding'],
  ['button.radius', 'radius-full', 'Button radius: the brand pill'],
  ['button.border-width', 'border-button', 'Button edge width'],
  ['field.border-width', 'border-field', 'Field edge width'],
  ['field.height', 'field-h', 'Field height'],
  ['field.row-height', 'control-h', 'Height of a field in one row with a button: the button height'],
  ['field.padding-x', 'field-px', 'Field side padding'],
  ['field.radius', 'radius-control', 'Field radius'],
  ['card.padding', 'block-p', 'Card padding'],
  ['card.radius', 'radius-block', 'Card radius'],
];
