import { Button, Stack } from '@utakata-ui/react';
import { useState } from 'react';

export default function ButtonBasicExample() {
  const [count, setCount] = useState(0);

  return (
    <Stack g="1rem" ai="start">
      <Button onClick={() => setCount((value) => value + 1)}>
        Add to cart
      </Button>
      <p role="status">Items in cart: {count}</p>
    </Stack>
  );
}
