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

export default function ConfirmBeforeDeleteExample() {
  const removeFile = useRef(createFlakyRequest()).current;
  const [deleted, setDeleted] = useState(false);

  return (
    <>
      {/* ConfirmDialog がタイトル・説明・キャンセル・確定の構造と、処理中の二重実行の防止を受け持ちます。 */}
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
          await removeFile();
          setDeleted(true);
        }}
      />
      <p role="status">{deleted ? 'report.pdf を削除しました。' : ''}</p>
    </>
  );
}
