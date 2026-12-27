import { Button, ConfirmDialog, DropdownMenu, Stack } from '@utakata-ui/react';
import { useRef, useState } from 'react';

// 削除リクエストの代わり。
const removeVersions = () =>
  new Promise<void>((resolve) => setTimeout(resolve, 300));

export default function MenuItemWithConfirmExample() {
  const trigger = useRef<HTMLButtonElement>(null);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState('');

  return (
    <Stack g="1rem" ai="start">
      <DropdownMenu.Root>
        <DropdownMenu.Trigger
          ref={trigger}
          render={<Button variant="outline" />}
        >
          report.pdf の操作
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Positioner sideOffset={4}>
            <DropdownMenu.Popup>
              <DropdownMenu.Item
                onClick={() => setMessage('report.pdf を複製しました。')}
              >
                複製
              </DropdownMenu.Item>
              <DropdownMenu.Separator />
              <DropdownMenu.Item
                onClick={() => {
                  setMessage('');
                  setConfirming(true);
                }}
              >
                古い版を削除…
              </DropdownMenu.Item>
            </DropdownMenu.Popup>
          </DropdownMenu.Positioner>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {/* メニューの項目は閉じると消えるので、確認はメニューの外に置いて open で開きます。 */}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="report.pdf の古い版を削除しますか？"
        description="最新版だけが残ります。古い版は元に戻せません。"
        cancelLabel="キャンセル"
        confirmLabel="削除する"
        pendingLabel="削除中…"
        errorMessage="古い版を削除できませんでした。もう一度お試しください。"
        variant="destructive"
        onConfirm={async () => {
          await removeVersions();
          setMessage('古い版を削除しました。');
        }}
      />
      <p role="status">{message}</p>
    </Stack>
  );
}
