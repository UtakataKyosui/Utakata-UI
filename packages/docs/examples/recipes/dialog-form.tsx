import { Button, Dialog, Field, Flex, Input, Stack } from '@utakata-ui/react';
import { type MouseEvent, useRef, useState } from 'react';

// 保存リクエストの代わりとなる、結果が決まっているモックです。
const save = () => new Promise<void>((resolve) => setTimeout(resolve, 300));

export default function DialogFormExample() {
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('うたかた');
  const [draft, setDraft] = useState(name);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  // 入力欄で Enter キーを押すと保存ボタンのクリックも発火します。
  async function onSave(event: MouseEvent) {
    event.preventDefault();
    if (saving) return;
    const value = draft.trim();
    if (!value) {
      setError('表示名を入力してください。');
      input.current?.focus();
      return;
    }
    setSaving(true);
    await save();
    setSaving(false);
    setName(value);
    setMessage(`表示名を「${value}」に変更しました。`);
    setOpen(false);
  }

  return (
    <Stack g="1rem" ai="start">
      <p>現在の表示名: {name}</p>
      <Dialog.Root
        open={open}
        onOpenChange={(next) => {
          if (saving) return;
          if (next) {
            // 開くたびに保存済みの値から編集を始めます。キャンセルした入力は捨てます。
            setDraft(name);
            setError('');
            setMessage('');
          }
          setOpen(next);
        }}
      >
        <Dialog.Trigger render={<Button variant="outline" />}>
          表示名を変更
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Backdrop />
          <Dialog.Popup>
            <form noValidate>
              <Stack g="1rem">
                <Dialog.Title>表示名を変更</Dialog.Title>
                <Field.Root name="display-name" invalid={Boolean(error)}>
                  <Field.Label>表示名</Field.Label>
                  <Input
                    ref={input}
                    required
                    autoComplete="nickname"
                    value={draft}
                    onChange={(event) => {
                      setDraft(event.target.value);
                      setError('');
                    }}
                  />
                  <Field.Error match={Boolean(error)}>{error}</Field.Error>
                </Field.Root>
                <Flex g="0.75rem" fxw="wrap">
                  <Dialog.Close
                    disabled={saving}
                    render={<Button variant="outline" />}
                  >
                    キャンセル
                  </Dialog.Close>
                  <Button
                    type="submit"
                    disabled={saving}
                    focusableWhenDisabled
                    onClick={onSave}
                  >
                    {saving ? '保存中…' : '保存'}
                  </Button>
                </Flex>
              </Stack>
            </form>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      <p role="status">{message}</p>
    </Stack>
  );
}
