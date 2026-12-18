import { Field, Input, Stack, Textarea } from '@utakata-ui/react';

export default function FieldLabelDescriptionExample() {
  return (
    <Stack g="1.5rem" style={{ maxWidth: '28rem' }}>
      <Field.Root name="display-name">
        <Field.Label>表示名</Field.Label>
        <Input autoComplete="nickname" />
        <Field.Description>
          コメント欄でほかの利用者に表示されます。
        </Field.Description>
      </Field.Root>
      <Field.Root name="bio">
        <Field.Label>自己紹介</Field.Label>
        <Textarea rows={4} maxLength={200} />
        <Field.Description>200文字以内。改行できます。</Field.Description>
      </Field.Root>
    </Stack>
  );
}
