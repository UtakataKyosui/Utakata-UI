import { Button, Flex, Stack } from '@utakata-ui/react';

export default function ButtonVariantsSizesExample() {
  return (
    <Stack g="1.5rem">
      {/* 操作の重要度に合わせて variant を選びます。主要な操作は 1 つにします。 */}
      <Flex g="0.75rem" fxw="wrap" ai="center">
        <Button>変更を公開</Button>
        <Button variant="secondary">下書きとして保存</Button>
        <Button variant="outline">プレビュー</Button>
        <Button variant="ghost">入力をリセット</Button>
        <Button variant="link">変更履歴を表示</Button>
      </Flex>
      <Flex g="0.75rem" fxw="wrap" ai="center">
        <Button variant="destructive">プロジェクトを削除</Button>
      </Flex>
      {/* size は見た目と操作領域の大きさです。意味は変わりません。 */}
      <Flex g="0.75rem" fxw="wrap" ai="center">
        <Button size="sm" variant="outline">
          小さいボタン（sm）
        </Button>
        <Button size="md" variant="outline">
          標準のボタン（md）
        </Button>
        <Button size="lg" variant="outline">
          大きいボタン（lg）
        </Button>
      </Flex>
    </Stack>
  );
}
