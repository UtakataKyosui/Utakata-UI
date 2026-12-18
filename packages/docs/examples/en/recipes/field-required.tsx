import { Button, Field, Input, Stack } from '@utakata-ui/react';
import { type MouseEvent, useRef, useState } from 'react';

export default function FieldRequiredExample() {
  const input = useRef<HTMLInputElement>(null);
  const [missing, setMissing] = useState(false);
  const [sent, setSent] = useState(false);

  // Pressing Enter in the input also clicks the submit button, so one handler
  // covers both. preventDefault stops the browser's own form submission.
  function onSubmit(event: MouseEvent) {
    event.preventDefault();
    const empty = !input.current?.value.trim();
    setMissing(empty);
    setSent(!empty);
    if (empty) input.current?.focus();
  }

  return (
    <form noValidate>
      <Stack g="1.5rem" style={{ maxWidth: '28rem' }}>
        <p>Fields marked “required” must be filled in.</p>
        <Field.Root name="full-name" invalid={missing}>
          <Field.Label>Full name (required)</Field.Label>
          <Input
            ref={input}
            required
            autoComplete="name"
            onChange={() => setMissing(false)}
          />
          <Field.Error match={missing}>Enter your full name.</Field.Error>
        </Field.Root>
        <Field.Root name="organization">
          <Field.Label>Company (optional)</Field.Label>
          <Input autoComplete="organization" />
        </Field.Root>
        <Button type="submit" onClick={onSubmit}>
          Send
        </Button>
        <p role="status">{sent ? 'Sent.' : ''}</p>
      </Stack>
    </form>
  );
}
