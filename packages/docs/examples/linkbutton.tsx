import { Flex, LinkButton } from '@utakata-ui/react';

// 別のページへ移動する操作です。見た目は Button でも、中身はネイティブのリンクです。
export default function LinkButtonExample() {
  return (
    <Flex g="0.75rem" fxw="wrap" ai="center">
      <LinkButton href="#signup">アカウントを作成</LinkButton>
      <LinkButton href="#pricing" variant="outline" size="sm">
        料金プランを見る
      </LinkButton>
      <LinkButton
        href="https://github.com/UtakataKyosui/Utakata-UI"
        target="_blank"
        variant="secondary"
      >
        GitHub のリポジトリ（新しいタブで開く）
      </LinkButton>
    </Flex>
  );
}
