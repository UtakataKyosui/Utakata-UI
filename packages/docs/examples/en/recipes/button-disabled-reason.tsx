import { Button, Flex, Stack } from '@utakata-ui/react';
import { useId, useState } from 'react';

export default function ButtonDisabledReasonExample() {
  const reasonId = useId();
  const [items, setItems] = useState(0);
  const [started, setStarted] = useState(false);
  const empty = items === 0;

  return (
    <Stack g="1rem">
      <Flex g="0.75rem" fxw="wrap" ai="center">
        <Button
          variant="outline"
          onClick={() => setItems((value) => value + 1)}
        >
          Add an item to the cart
        </Button>
        {/* focusableWhenDisabled keeps the button focusable so the reason is read as its description. */}
        <Button
          disabled={empty}
          focusableWhenDisabled
          aria-describedby={reasonId}
          onClick={() => setStarted(true)}
        >
          Go to checkout
        </Button>
      </Flex>
      <p id={reasonId}>
        {empty
          ? 'Your cart is empty, so you cannot check out yet.'
          : `Items in cart: ${items}`}
      </p>
      <p role="status">{started ? 'Checkout started.' : ''}</p>
    </Stack>
  );
}
