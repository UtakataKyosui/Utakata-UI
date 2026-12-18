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
          商品をカートに追加
        </Button>
        {/* focusableWhenDisabled で無効なままフォーカスでき、理由を説明として読み上げます。 */}
        <Button
          disabled={empty}
          focusableWhenDisabled
          aria-describedby={reasonId}
          onClick={() => setStarted(true)}
        >
          注文手続きへ進む
        </Button>
      </Flex>
      <p id={reasonId}>
        {empty
          ? 'カートが空のため、注文手続きへ進めません。'
          : `カートの商品: ${items} 点`}
      </p>
      <p role="status">{started ? '注文手続きを開始しました。' : ''}</p>
    </Stack>
  );
}
