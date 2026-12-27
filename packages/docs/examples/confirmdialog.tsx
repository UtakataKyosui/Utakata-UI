import { Button, ConfirmDialog } from '@utakata-ui/react';
import { useRef, useState } from 'react';

// 削除リクエストの代わりとなる、結果が決まっているモックです。1回目は失敗します。
function createFlakyRequest() {
  let attempts = 0;
  return async () => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    attempts += 1;
    if (attempts === 1) throw new Error('network');
  };
}

export default function ConfirmDialogExample() {
  const removeFile = useRef(createFlakyRequest()).current;
  const [deleted, setDeleted] = useState(false);
  return (
    <>
      <ConfirmDialog
        trigger={<Button variant="outline">report.pdf を削除</Button>}
        title="report.pdf を削除しますか？"
        description="ファイルは完全に削除され、元に戻せません。"
        cancelLabel="キャンセル"
        confirmLabel="削除する"
        pendingLabel="削除中…"
        confirmErrorMessage="ファイルを削除できませんでした。もう一度お試しください。"
        variant="destructive"
        onConfirm={async () => {
          // Promise を返すと、完了まで閉じず、二重に実行されません。
          await removeFile();
          setDeleted(true);
        }}
      />
      <p role="status">{deleted ? 'report.pdf を削除しました。' : ''}</p>
    </>
  );
}
