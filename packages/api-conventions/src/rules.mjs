/** Values each shared prop may accept. A component may use a subset. */
export const vocabulary = {
  size: ['sm', 'md', 'lg'],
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

/** Standard prop name to the synonyms that must not be used for it. */
export const aliases = {
  open: ['isOpen', 'visible', 'show'],
  onOpenChange: ['onOpen', 'onClose', 'onToggle'],
  disabled: ['isDisabled'],
  required: ['isRequired'],
  current: ['active'],
  variant: ['appearance', 'kind', 'color', 'tone'],
  error: ['errorMessage', 'errorText'],
  description: ['helperText', 'hint'],
  startIcon: ['leftIcon', 'iconLeft'],
  endIcon: ['rightIcon', 'iconRight'],
  size: ['controlSize'],
  g: ['gap', 'spacing'],
};

/** Prefixes a boolean prop must not start with (followed by a capital). */
export const booleanPrefixes = ['is', 'has', 'hide', 'no', 'disable'];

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
];
