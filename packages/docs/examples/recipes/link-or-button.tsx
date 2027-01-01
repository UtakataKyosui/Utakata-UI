import { Button, Flex, LinkButton, Stack } from '@utakata-ui/react';
import { useState } from 'react';

export default function LinkOrButtonExample() {
  const [shown, setShown] = useState(false);

  return (
    <Stack g="1rem">
      <Flex g="0.75rem" fxw="wrap" ai="center">
        {/* 別の場所へ移動する: リンク。新しいタブで開く、URL をコピーするなどの操作も使えます。 */}
        <LinkButton href="#pricing">料金プランを見る</LinkButton>
        <LinkButton
          href="https://example.com/guide"
          target="_blank"
          variant="outline"
        >
          利用ガイド（新しいタブで開く）
        </LinkButton>
        {/* この画面で何かを実行する: ボタン。 */}
        <Button variant="secondary" onClick={() => setShown(true)}>
          招待コードを表示
        </Button>
      </Flex>
      <p role="status">{shown ? '招待コード: UTAKATA-2024' : ''}</p>
    </Stack>
  );
}
