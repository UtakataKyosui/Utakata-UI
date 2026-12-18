import { Button, Field, Input, Stack } from '@utakata-ui/react';
import { type MouseEvent, useRef, useState } from 'react';

export default function FieldRequiredExample() {
  const input = useRef<HTMLInputElement>(null);
  const [missing, setMissing] = useState(false);
  const [sent, setSent] = useState(false);

  // 入力欄で Enter キーを押すと送信ボタンのクリックも発火するため、このハンドラー1つで
  // 両方を扱えます。preventDefault でブラウザー標準のフォーム送信を止めます。
  function onSubmit(event: MouseEvent) {
    event.preventDefault();
    const empty = !input.current?.value.trim();
    setMissing(empty);
    setSent(!empty);
    if (empty) input.current?.focus();
  }

  return (
    <form noValidate>
      <Stack g="1.5rem" style={{ maxWidth: '28rem' }}>
        <p>「必須」と書かれた項目は入力が必要です。</p>
        <Field.Root name="full-name" invalid={missing}>
          <Field.Label>氏名（必須）</Field.Label>
          <Input
            ref={input}
            required
            autoComplete="name"
            onChange={() => setMissing(false)}
          />
          <Field.Error match={missing}>氏名を入力してください。</Field.Error>
        </Field.Root>
        <Field.Root name="organization">
          <Field.Label>会社名（任意）</Field.Label>
          <Input autoComplete="organization" />
        </Field.Root>
        <Button type="submit" onClick={onSubmit}>
          送信する
        </Button>
        <p role="status">{sent ? '送信しました。' : ''}</p>
      </Stack>
    </form>
  );
}
