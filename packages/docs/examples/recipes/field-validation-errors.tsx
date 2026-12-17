import { Button, Field, Stack } from '@utakata-ui/react';
import { type MouseEvent, useRef, useState } from 'react';

// 送信リクエストの代わりとなる、結果が決まっているモックです。
const submit = () => new Promise<void>((resolve) => setTimeout(resolve, 300));

function validate(email: string) {
  if (!email.trim()) return 'メールアドレスを入力してください。';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return 'name@example.com の形式で入力してください。';
  return '';
}

export default function FieldValidationErrorsExample() {
  const input = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');

  // 入力欄で Enter キーを押すと送信ボタンのクリックも発火するため、このハンドラー1つで
  // 両方を扱えます。preventDefault でブラウザー標準のフォーム送信を止めます。
  async function onSubmit(event: MouseEvent) {
    event.preventDefault();
    const message = validate(email);
    setError(message);
    if (message) {
      input.current?.focus();
      return;
    }
    setStatus('sending');
    await submit();
    setStatus('sent');
  }

  return (
    <form noValidate>
      <Stack g="1rem" style={{ maxWidth: '28rem' }}>
        <Field.Root name="email" invalid={Boolean(error)}>
          <Field.Label>メールアドレス</Field.Label>
          <Field.Control
            ref={input}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError('');
            }}
          />
          <Field.Description>領収書の送付にのみ使用します。</Field.Description>
          <Field.Error match={Boolean(error)}>{error}</Field.Error>
        </Field.Root>
        <Button
          type="submit"
          disabled={status === 'sending'}
          onClick={onSubmit}
        >
          {status === 'sending' ? '送信中…' : '登録する'}
        </Button>
        <p role="status">{status === 'sent' ? '登録しました。' : ''}</p>
      </Stack>
    </form>
  );
}
