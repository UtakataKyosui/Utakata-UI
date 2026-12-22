import { Field, Stack } from '@utakata-ui/react';

export default function FieldExample() {
  return (
    <Stack style={{ gap: '1.5rem', maxWidth: '28rem' }}>
      <Field.Root name="email">
        <Field.Label>メールアドレス</Field.Label>
        <Field.Control
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
        />
        <Field.Description>
          入力を試せます。内容は送信・保存されません。
        </Field.Description>
      </Field.Root>
      <Field.Root name="disabled-email" disabled>
        <Field.Label>メールアドレス（無効）</Field.Label>
        <Field.Control type="email" defaultValue="hello@example.com" />
        <Field.Description>disabledの表示例です。</Field.Description>
      </Field.Root>
      <Field.Root name="postal-code">
        <Field.Label>郵便番号（小さい入力欄）</Field.Label>
        {/* controlSize は高さ・文字・余白の段階、w は固有の幅が必要なときに指定します。 */}
        <Field.Control controlSize="sm" autoComplete="postal-code" w="12rem" />
      </Field.Root>
      <Field.Root name="title">
        <Field.Label>タイトル（大きい入力欄）</Field.Label>
        <Field.Control controlSize="lg" />
      </Field.Root>
    </Stack>
  );
}
