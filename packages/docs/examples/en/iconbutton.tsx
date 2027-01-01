import { Flex, IconButton } from '@utakata-ui/react';
import { useState } from 'react';

// Decorative icon. The `label` prop is the name, so no aria attributes are needed.
function SaveIcon() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="currentColor"
    >
      <path d="M2 2h9l3 3v9H2zM5 2v4h6V2M4 14v-4h8v4" />
    </svg>
  );
}

export default function IconButtonExample() {
  const [saved, setSaved] = useState(0);
  return (
    <Flex g="0.75rem" fxw="wrap" ai="center">
      <IconButton
        icon={<SaveIcon />}
        label="Save draft"
        variant="outline"
        onClick={() => setSaved((value) => value + 1)}
      />
      <IconButton icon={<SaveIcon />} label="Save (small)" size="sm" />
      <IconButton icon={<SaveIcon />} label="Save (large)" size="lg" />
      <IconButton icon={<SaveIcon />} label="Save (disabled)" disabled />
      <p role="status">Saved: {saved}</p>
    </Flex>
  );
}
