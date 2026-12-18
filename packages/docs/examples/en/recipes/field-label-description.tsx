import { Field, Input, Stack, Textarea } from '@utakata-ui/react';

export default function FieldLabelDescriptionExample() {
  return (
    <Stack g="1.5rem" style={{ maxWidth: '28rem' }}>
      <Field.Root name="display-name">
        <Field.Label>Display name</Field.Label>
        <Input autoComplete="nickname" />
        <Field.Description>
          Shown to other people in comments.
        </Field.Description>
      </Field.Root>
      <Field.Root name="bio">
        <Field.Label>About you</Field.Label>
        <Textarea rows={4} maxLength={200} />
        <Field.Description>
          Up to 200 characters. Line breaks are allowed.
        </Field.Description>
      </Field.Root>
    </Stack>
  );
}
