import { Button, TextField, TitledDialog } from '@utakata-ui/react';
import { useState } from 'react';

// タイトル・本文・閉じるボタンの文言を必須にした、汎用のダイアログです。
export default function TitledDialogExample() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('うたかた');
  const [draft, setDraft] = useState(name);

  return (
    <>
      <TitledDialog
        open={open}
        onOpenChange={(next) => {
          if (next) setDraft(name);
          setOpen(next);
        }}
        trigger={<Button variant="outline">プロフィールを編集</Button>}
        title="プロフィールを編集"
        description="表示名はチームのメンバーに表示されます。"
        closeLabel="キャンセル"
        actions={
          <Button
            onClick={() => {
              setName(draft);
              setOpen(false);
            }}
          >
            保存
          </Button>
        }
      >
        <TextField label="表示名" value={draft} onValueChange={setDraft} />
      </TitledDialog>
      <p role="status">表示名: {name}</p>
    </>
  );
}
