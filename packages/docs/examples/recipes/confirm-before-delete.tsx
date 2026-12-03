import { AlertDialog, Button } from '@utakata-ui/react';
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
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [deleted, setDeleted] = useState(false);

  async function confirm() {
    if (pending) return;
    setPending(true);
    setError('');
    try {
      await removeFile();
      setDeleted(true);
      setOpen(false);
    } catch {
      setError('ファイルを削除できませんでした。もう一度お試しください。');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <AlertDialog.Root
        open={open}
        onOpenChange={(next) => {
          if (!pending) setOpen(next);
        }}
      >
        <AlertDialog.Trigger render={<Button variant="outline" />}>
          report.pdf を削除
        </AlertDialog.Trigger>
        <AlertDialog.Portal>
          <AlertDialog.Backdrop />
          <AlertDialog.Popup>
            <AlertDialog.Title>report.pdf を削除しますか？</AlertDialog.Title>
            <AlertDialog.Description>
              ファイルは完全に削除され、元に戻せません。
            </AlertDialog.Description>
            {error ? <p role="alert">{error}</p> : null}
            {/* キャンセルを先に置き、最初のフォーカスを受け取るようにします。 */}
            <AlertDialog.Close render={<Button variant="outline" />}>
              キャンセル
            </AlertDialog.Close>
            <Button variant="destructive" disabled={pending} onClick={confirm}>
              {pending ? '削除中…' : '削除する'}
            </Button>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
      <p role="status">{deleted ? 'report.pdf を削除しました。' : ''}</p>
    </>
  );
}
