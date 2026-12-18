import { Button, Dialog, Stack } from '@utakata-ui/react';

export default function DialogBasicExample() {
  return (
    <Dialog.Root>
      <Dialog.Trigger render={<Button variant="outline" />}>
        配送について
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Popup>
          <Stack g="1rem">
            <Dialog.Title>配送について</Dialog.Title>
            <Dialog.Description>
              ご注文から 3〜5 営業日でお届けします。
            </Dialog.Description>
            <ul>
              <li>5,000 円以上のご注文は送料無料です。</li>
              <li>発送後に追跡番号をメールでお知らせします。</li>
            </ul>
            <Dialog.Close render={<Button />}>閉じる</Dialog.Close>
          </Stack>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
