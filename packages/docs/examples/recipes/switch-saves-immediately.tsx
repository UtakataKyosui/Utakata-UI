import { Alert, Field, Stack, Switch } from '@utakata-ui/react';
import { useRef, useState } from 'react';

// 設定を保存するリクエストの代わり。1 回目は失敗します。
function createFlakySave() {
  let attempts = 0;
  return async () => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    attempts += 1;
    if (attempts === 1) throw new Error('network');
  };
}

export default function SwitchSavesImmediatelyExample() {
  const save = useRef(createFlakySave()).current;
  const [enabled, setEnabled] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onChange(next: boolean) {
    // 先に切り替えて見せ、保存できなければ元の値へ戻します。
    setEnabled(next);
    setError(null);
    setSaving(true);
    try {
      await save();
    } catch {
      setEnabled(!next);
      setError(
        '通知の設定を保存できず、元に戻しました。もう一度切り替えてください。',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack g="1rem">
      <Field.Root name="notifications">
        <Stack g="0.25rem">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {/* 保存中は readOnly にして、フォーカスを保ったまま二重の変更を防ぎます。 */}
            <Switch.Root
              checked={enabled}
              readOnly={saving}
              onCheckedChange={onChange}
            >
              <Switch.Thumb />
            </Switch.Root>
            <Field.Label>メールで通知を受け取る</Field.Label>
          </div>
          <Field.Description>
            切り替えるとすぐに保存されます。
          </Field.Description>
        </Stack>
      </Field.Root>
      <Alert.Feedback variant="destructive" message={error} />
    </Stack>
  );
}
