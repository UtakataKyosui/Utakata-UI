import { Button, Flex, Stack, Toast, useToastManager } from '@utakata-ui/react';
import { useState } from 'react';

function ToastList() {
  const { toasts } = useToastManager();
  return toasts.map((toast) => (
    <Toast.Root key={toast.id} toast={toast}>
      <Toast.Content>
        <Toast.Title />
        <Toast.Description />
        <Toast.Action />
        <Toast.Close>閉じる</Toast.Close>
      </Toast.Content>
    </Toast.Root>
  ));
}

function Message() {
  const manager = useToastManager();
  const [archived, setArchived] = useState(false);

  function archive() {
    setArchived(true);
    const id = manager.add({
      title: 'アーカイブしました',
      description: '「会議の議事録」を移動しました。',
      // 操作を含む通知は、読む前に消えないよう自動では閉じません。
      timeout: 0,
      actionProps: {
        children: '元に戻す',
        onClick: () => {
          setArchived(false);
          manager.close(id);
        },
      },
    });
  }

  return (
    <Flex g="0.75rem" ai="center" fxw="wrap">
      <span>会議の議事録{archived ? '（アーカイブ済み）' : ''}</span>
      {/* 通知を閉じた後も、同じ操作を画面に残します。 */}
      <Button
        variant="outline"
        size="sm"
        onClick={() => (archived ? setArchived(false) : archive())}
      >
        {archived ? '受信箱に戻す' : 'アーカイブ'}
      </Button>
    </Flex>
  );
}

export default function UndoNotificationExample() {
  return (
    <Toast.Provider>
      <Stack>
        <Message />
      </Stack>
      <Toast.Portal>
        <Toast.Viewport aria-label="通知">
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}
