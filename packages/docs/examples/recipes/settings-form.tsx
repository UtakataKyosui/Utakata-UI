import {
  Alert,
  Button,
  Stack,
  TextareaField,
  TextField,
} from '@utakata-ui/react';
import { type MouseEvent, useRef, useState } from 'react';

// 保存リクエストの代わり。1 回目は失敗し、2 回目から成功します。
function createFlakySave() {
  let attempts = 0;
  return async () => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    attempts += 1;
    if (attempts === 1) throw new Error('network');
  };
}

type Errors = { name?: string; email?: string };

function validate(name: string, email: string): Errors {
  const errors: Errors = {};
  if (!name.trim()) errors.name = '表示名を入力してください。';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    errors.email = 'name@example.com の形式で入力してください。';
  return errors;
}

export default function SettingsFormExample() {
  const save = useRef(createFlakySave()).current;
  const nameInput = useRef<HTMLInputElement>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [bio, setBio] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>(
    'idle',
  );
  const saving = status === 'saving';

  // 入力欄で Enter を押したときも、送信ボタンのクリックとして届きます。
  async function onSave(event: MouseEvent) {
    event.preventDefault();
    if (saving) return;
    const found = validate(name, email);
    setErrors(found);
    if (found.name || found.email) {
      setStatus('idle');
      // 最初にエラーがある欄へ移動します。
      (found.name ? nameInput : emailInput).current?.focus();
      return;
    }
    setStatus('saving');
    try {
      await save();
      setStatus('saved');
    } catch {
      // 入力は残したまま知らせるので、そのまま再送信できます。
      setStatus('failed');
    }
  }

  return (
    <form noValidate>
      <Stack g="1rem" style={{ maxWidth: '28rem' }}>
        <TextField
          ref={nameInput}
          label="表示名（必須）"
          name="display-name"
          autoComplete="nickname"
          required
          readOnly={saving}
          value={name}
          onValueChange={(value) => {
            setName(value);
            setErrors(({ name: _, ...rest }) => rest);
          }}
          error={errors.name ?? ''}
        />
        <TextField
          ref={emailInput}
          label="メールアドレス（必須）"
          type="email"
          name="email"
          autoComplete="email"
          required
          description="お知らせの送信先に使います。"
          readOnly={saving}
          value={email}
          onValueChange={(value) => {
            setEmail(value);
            setErrors(({ email: _, ...rest }) => rest);
          }}
          error={errors.email ?? ''}
        />
        <TextareaField
          label="自己紹介（任意）"
          name="bio"
          maxLength={200}
          description="200 文字以内。"
          readOnly={saving}
          value={bio}
          onValueChange={setBio}
        />
        <Button
          type="submit"
          disabled={saving}
          focusableWhenDisabled
          onClick={onSave}
        >
          {saving ? '保存中…' : '設定を保存'}
        </Button>
        <Alert.Feedback
          variant={status === 'failed' ? 'destructive' : 'default'}
          message={
            status === 'failed'
              ? '設定を保存できませんでした。もう一度「設定を保存」を押してください。'
              : status === 'saved'
                ? '設定を保存しました。'
                : null
          }
        />
      </Stack>
    </form>
  );
}
