import { Button, Flex, LinkButton, Stack } from '@utakata-ui/react';
import { useState } from 'react';

export default function LinkOrButtonExample() {
  const [shown, setShown] = useState(false);

  return (
    <Stack g="1rem">
      <Flex g="0.75rem" fxw="wrap" ai="center">
        {/* Goes somewhere: a link. People can open it in a new tab or copy its address. */}
        <LinkButton href="#pricing">See pricing</LinkButton>
        <LinkButton
          href="https://example.com/guide"
          target="_blank"
          variant="outline"
        >
          User guide (opens in a new tab)
        </LinkButton>
        {/* Does something on this page: a button. */}
        <Button variant="secondary" onClick={() => setShown(true)}>
          Show invitation code
        </Button>
      </Flex>
      <p role="status">{shown ? 'Invitation code: UTAKATA-2024' : ''}</p>
    </Stack>
  );
}
