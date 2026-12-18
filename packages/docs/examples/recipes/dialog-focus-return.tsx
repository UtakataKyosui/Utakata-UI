import { Button, Dialog, Flex, Stack } from '@utakata-ui/react';
import { useRef, useState } from 'react';

export default function DialogFocusReturnExample() {
  const summary = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);

  return (
    <Stack g="1rem" ai="start">
      <p ref={summary} tabIndex={-1}>
        {done
          ? '通知を設定しました。毎週月曜日にまとめが届きます。'
          : '通知はまだ設定されていません。'}
      </p>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        {done ? null : (
          <Dialog.Trigger render={<Button />}>通知を設定する</Dialog.Trigger>
        )}
        <Dialog.Portal>
          <Dialog.Backdrop />
          {/* 設定するとトリガーが消えるため、閉じた後は結果の文へフォーカスを移します。
              キャンセルやEscapeでは既定どおりトリガーへ戻ります。 */}
          <Dialog.Popup finalFocus={done ? summary : true}>
            <Stack g="1rem">
              <Dialog.Title>週ごとのまとめを受け取りますか？</Dialog.Title>
              <Dialog.Description>
                毎週月曜日に、更新のまとめをメールでお送りします。
              </Dialog.Description>
              <Flex g="0.75rem" fxw="wrap">
                <Dialog.Close render={<Button variant="outline" />}>
                  キャンセル
                </Dialog.Close>
                <Button
                  onClick={() => {
                    setDone(true);
                    setOpen(false);
                  }}
                >
                  受け取る
                </Button>
              </Flex>
            </Stack>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </Stack>
  );
}
