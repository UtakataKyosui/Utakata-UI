import { Stack, TextField } from '@utakata-ui/react';
import { useState } from 'react';

export default function TextFieldExample() {
  const [email, setEmail] = useState('');
  const [checked, setChecked] = useState(false);
  // 入力欄を離れた後にだけ検証します。空文字列のときはエラーなしとして扱われます。
  const error =
    checked && email !== '' && !email.includes('@')
      ? '「name@example.com」の形式で入力してください。'
      : '';
  return (
    <Stack style={{ gap: '1.5rem', maxWidth: '28rem' }}>
      <TextField
        label="メールアドレス（必須）"
        type="email"
        name="email"
        autoComplete="email"
        required
        description="領収書の送付にのみ使います。入力内容は送信・保存されません。"
        value={email}
        onValueChange={setEmail}
        onBlur={() => setChecked(true)}
        errorMessage={error}
      />
      <TextField
        label="ニックネーム（小）"
        name="nickname"
        autoComplete="nickname"
        size="sm"
      />
      <TextField
        label="アカウントID（読み取り専用）"
        name="account-id"
        readOnly
        defaultValue="utakata-001"
      />
      <TextField label="名前（無効）" disabled defaultValue="山田 花子" />
    </Stack>
  );
}
