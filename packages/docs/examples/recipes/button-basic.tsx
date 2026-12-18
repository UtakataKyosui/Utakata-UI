import { Button, Stack } from '@utakata-ui/react';
import { useState } from 'react';

export default function ButtonBasicExample() {
  const [count, setCount] = useState(0);

  return (
    <Stack g="1rem" ai="start">
      <Button onClick={() => setCount((value) => value + 1)}>
        カートに追加
      </Button>
      <p role="status">カートの商品: {count} 点</p>
    </Stack>
  );
}
