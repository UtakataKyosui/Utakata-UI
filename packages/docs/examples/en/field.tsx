import { Field, Stack } from '@utakata-ui/react';

export default function FieldExample() {
  return (
    <Stack style={{ gap: '1.5rem', maxWidth: '28rem' }}>
      <Field.Root name="email">
        <Field.Label>Email address</Field.Label>
        <Field.Control
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
        />
        <Field.Description>
          Try typing. The input is not submitted or saved.
        </Field.Description>
      </Field.Root>
      <Field.Root name="disabled-email" disabled>
        <Field.Label>Email address (disabled)</Field.Label>
        <Field.Control type="email" defaultValue="hello@example.com" />
        <Field.Description>An example of the disabled state.</Field.Description>
      </Field.Root>
      <Field.Root name="postal-code">
        <Field.Label>Postal code (small)</Field.Label>
        {/* controlSize sets the height, text and padding; w gives it its own width. */}
        <Field.Control controlSize="sm" autoComplete="postal-code" w="12rem" />
      </Field.Root>
      <Field.Root name="title">
        <Field.Label>Title (large)</Field.Label>
        <Field.Control controlSize="lg" />
      </Field.Root>
    </Stack>
  );
}
