import { Button, Field, Stack } from '@utakata-ui/react';
import { type MouseEvent, useRef, useState } from 'react';

// Deterministic stand-in for your submit request.
const submit = () => new Promise<void>((resolve) => setTimeout(resolve, 300));

function validate(email: string) {
  if (!email.trim()) return 'Enter your email address.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return 'Enter an email address like name@example.com.';
  return '';
}

export default function FieldValidationErrorsExample() {
  const input = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');

  // Pressing Enter in the input also clicks the submit button, so one handler
  // covers both. preventDefault stops the browser's own form submission.
  async function onSubmit(event: MouseEvent) {
    event.preventDefault();
    const message = validate(email);
    setError(message);
    if (message) {
      input.current?.focus();
      return;
    }
    setStatus('sending');
    await submit();
    setStatus('sent');
  }

  return (
    <form noValidate>
      <Stack g="1rem" style={{ maxWidth: '28rem' }}>
        <Field.Root name="email" invalid={Boolean(error)}>
          <Field.Label>Email address</Field.Label>
          <Field.Control
            ref={input}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError('');
            }}
          />
          <Field.Description>
            We only use it to send receipts.
          </Field.Description>
          <Field.Error match={Boolean(error)}>{error}</Field.Error>
        </Field.Root>
        <Button
          type="submit"
          disabled={status === 'sending'}
          onClick={onSubmit}
        >
          {status === 'sending' ? 'Sending…' : 'Subscribe'}
        </Button>
        <p role="status">{status === 'sent' ? 'Subscribed.' : ''}</p>
      </Stack>
    </form>
  );
}
