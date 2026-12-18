import { Field, Input, Stack, Textarea } from '@utakata-ui/react';

export default function FieldDisabledReadOnlyExample() {
  return (
    <Stack g="1.5rem" style={{ maxWidth: '28rem' }}>
      {/* readOnly: can be focused and selected, and is submitted with the form. */}
      <Field.Root name="member-id">
        <Field.Label>Member ID</Field.Label>
        <Input readOnly defaultValue="UT-2048-0193" />
        <Field.Description>
          This cannot be changed. You can select and copy it.
        </Field.Description>
      </Field.Root>
      {/* disabled: skipped by Tab and not submitted with the form. */}
      <Field.Root name="invoice-note" disabled>
        <Field.Label>Invoice note</Field.Label>
        <Textarea rows={3} />
        <Field.Description>
          Available only on plans paid by invoice.
        </Field.Description>
      </Field.Root>
    </Stack>
  );
}
