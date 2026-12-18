import { Field, Input, Stack, Textarea } from '@utakata-ui/react';

export default function FieldDisabledReadOnlyExample() {
  return (
    <Stack g="1.5rem" style={{ maxWidth: '28rem' }}>
      {/* readOnly: フォーカスと選択ができ、フォーム送信にも含まれます。 */}
      <Field.Root name="member-id">
        <Field.Label>会員番号</Field.Label>
        <Input readOnly defaultValue="UT-2048-0193" />
        <Field.Description>
          変更できません。選択してコピーできます。
        </Field.Description>
      </Field.Root>
      {/* disabled: Tab キーで移動できず、フォーム送信にも含まれません。 */}
      <Field.Root name="invoice-note" disabled>
        <Field.Label>請求書の備考</Field.Label>
        <Textarea rows={3} />
        <Field.Description>
          請求書払いのプランでのみ入力できます。
        </Field.Description>
      </Field.Root>
    </Stack>
  );
}
