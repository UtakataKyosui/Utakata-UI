/** Values each shared prop may accept. A component may use a subset. */
export const vocabulary = {
  size: ['sm', 'md', 'lg'],
  controlSize: ['sm', 'md', 'lg'],
  width: ['hug', 'fill'],
  variant: [
    'solid',
    'secondary',
    'outline',
    'ghost',
    'subtle',
    'destructive',
    'link',
  ],
  orientation: ['horizontal', 'vertical'],
  side: ['top', 'right', 'bottom', 'left'],
  align: ['inline-start', 'inline-end', 'block-start', 'block-end'],
};

/**
 * Vocabulary props that also have an open CSS meaning. Their vocabulary applies
 * only to a branch made of string literals; `width: number | string` is a length.
 */
export const semanticOnly = ['width'];

/**
 * Standard prop names and the role each one states. `takes` says what to pass,
 * `not` what to keep out, and `example` shows a use; violation messages and the
 * README print them. `aliases` are names that must not be used for the role.
 * With `kind`, a name is an alias only when the prop takes that kind of value.
 */
export const standards = {
  open: {
    aliases: ['visible', 'show', 'isVisible', 'isShown'],
    takes: 'whether the popup or panel is open',
    not: 'whether an animation has finished',
    example: 'open={menuOpen}',
  },
  onOpenChange: {
    aliases: ['onOpen', 'onClose', 'onToggle'],
    takes: 'a function that receives the next open state',
    not: 'the end of the animation (onOpenChangeComplete) or a user action (onConfirm)',
    example: 'onOpenChange={(open) => setMenuOpen(open)}',
  },
  isCurrent: {
    kind: 'boolean',
    aliases: ['current', 'active', 'isActive'],
    takes: 'whether the item is the current location',
    not: 'a page number, or a pressed or focused state',
    example: 'isCurrent={page === 2}',
  },
  variant: {
    aliases: ['appearance'],
    takes: 'the visual form',
    not: 'a meaning (tone), a color (color) or a type of content (kind)',
    example: 'variant="outline"',
  },
  errorMessage: {
    kind: 'text',
    aliases: ['error', 'errorText'],
    takes:
      'the text of the error shown now, saying how to fix it; the control becomes invalid',
    not: 'a caught value (error) or text prepared for a failed action (<action>ErrorMessage)',
    example: 'errorMessage="Enter a name."',
  },
  description: {
    aliases: ['helperText', 'hint'],
    takes: 'help that is always shown',
    not: 'an error (errorMessage)',
    example: 'description="Up to 20 characters"',
  },
  startIcon: {
    aliases: ['leftIcon', 'iconLeft'],
    takes:
      'a decorative graphic before the label, hidden from assistive technology',
    not: 'information missing from the label, or a control',
    example: 'startIcon={<SaveIcon />}',
  },
  endIcon: {
    aliases: ['rightIcon', 'iconRight'],
    takes:
      'a decorative graphic after the label, hidden from assistive technology',
    not: 'information missing from the label, or a control',
    example: 'endIcon={<ArrowIcon />}',
  },
  size: {
    aliases: ['controlSize'],
    takes: 'a step of the shared size scale',
    not: 'a CSS length',
    example: 'size="sm"',
  },
  g: {
    aliases: ['gap', 'spacing'],
    takes: 'the space between children, as in Lism',
    not: 'the outer margin',
    example: 'g="20"',
  },
};

/**
 * Names that are synonyms only when they accept one of `values`. `variant` is
 * the visual form; `tone` (meaning), `color` (a color or data color) and `kind`
 * (a type of content) are separate concepts unless they select a form.
 */
export const valueAliases = {
  variant: {
    names: ['tone', 'color', 'kind'],
    values: ['solid', 'outline', 'ghost', 'subtle', 'link'],
  },
};

/**
 * Booleans that HTML or Base UI already name. They keep that name, and adding
 * "is" to one of them makes an alias. Every other boolean is `is<State>`, or
 * `default<State>` for an uncontrolled start.
 */
export const platformBooleans = [
  'open',
  'defaultOpen',
  'disabled',
  'required',
  'readOnly',
  'checked',
  'defaultChecked',
  'pressed',
  'defaultPressed',
  'multiple',
  'modal',
  'invalid',
];

/** Words that make a boolean name negative after `is` or at its start. */
export const negativeWords = ['hide', 'no', 'not', 'disable'];

/**
 * Intentional deviations. `key` is the violation key; `reason` and `decision`
 * (a repository path) are required. Known debt belongs in baseline.json.
 */
export const exceptions = [
  {
    key: 'Resizable.Group.onLayoutChange|change-callback|other-value',
    reason:
      'Panel sizes are uncontrolled by design. The only layout prop is the unrelated one inherited from Lism.',
    decision: '.ael/api-conventions.k',
  },
  {
    key: 'Field.Control.controlSize|alias|size',
    reason:
      'The native numeric size attribute keeps the name "size", so the size scale needs another name here.',
    decision: 'design/v2/adoption-adr.md',
  },
];
