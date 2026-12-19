import { ActionButton, Flex } from '@utakata-ui/react';
import { useState } from 'react';

// A decorative icon. The visible ActionButton label is the name.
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

export default function ActionButtonExample() {
  const [saved, setSaved] = useState(0);
  return (
    <Flex g="0.75rem" fxw="wrap" ai="center">
      <ActionButton
        label="Save draft"
        startIcon={<SaveIcon />}
        onClick={() => setSaved((value) => value + 1)}
      />
      <ActionButton label="Next" endIcon="→" variant="outline" />
      <ActionButton label="Publish" variant="secondary" size="sm" disabled />
      <p role="status">Saved: {saved}</p>
    </Flex>
  );
}
