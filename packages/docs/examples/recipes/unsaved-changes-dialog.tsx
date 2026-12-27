import {
  AlertDialog,
  Button,
  Flex,
  Stack,
  TextareaField,
} from '@utakata-ui/react';
import { useRef, useState } from 'react';

export default function UnsavedChangesDialogExample() {
  const heading = useRef<HTMLParagraphElement>(null);
  const [saved, setSaved] = useState('');
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState(true);
  const [asking, setAsking] = useState(false);

  function leave() {
    setAsking(false);
    setEditing(false);
    // 変更がなければ確認は開かないので、ここでもフォーカスを移します。
    heading.current?.focus();
  }

  return (
    <Stack g="1rem" ai="start" style={{ maxWidth: '28rem' }}>
      <p ref={heading} tabIndex={-1}>
        {editing
          ? 'メモを編集しています。'
          : `保存済みのメモ: ${saved || '（なし）'}`}
      </p>
      {editing ? (
        <>
          <TextareaField
            label="メモ"
            name="note"
            value={draft}
            onValueChange={setDraft}
          />
          <Button
            variant="outline"
            onClick={() => (draft === saved ? leave() : setAsking(true))}
          >
            編集を終える
          </Button>
        </>
      ) : (
        <Button
          variant="outline"
          onClick={() => {
            setDraft(saved);
            setEditing(true);
          }}
        >
          メモを編集
        </Button>
      )}
      {/* 選択肢が 3 つあるので、ConfirmDialog ではなく AlertDialog を組み立てます。 */}
      <AlertDialog.Root open={asking} onOpenChange={setAsking}>
        <AlertDialog.Portal>
          <AlertDialog.Backdrop />
          <AlertDialog.Popup finalFocus={editing ? true : heading}>
            <Stack g="1rem">
              <AlertDialog.Title>変更を保存しますか？</AlertDialog.Title>
              <AlertDialog.Description>
                保存せずに終えると、入力した内容は失われます。
              </AlertDialog.Description>
              <Flex g="0.75rem" fxw="wrap">
                {/* 何も失わない操作を先頭に置き、最初のフォーカスを受け取らせます。 */}
                <AlertDialog.Close render={<Button variant="outline" />}>
                  編集を続ける
                </AlertDialog.Close>
                <Button
                  onClick={() => {
                    setSaved(draft);
                    leave();
                  }}
                >
                  保存して終える
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => {
                    setDraft(saved);
                    leave();
                  }}
                >
                  変更を破棄
                </Button>
              </Flex>
            </Stack>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </Stack>
  );
}
