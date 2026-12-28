import { Stack, TextareaField } from '@utakata-ui/react';
import { useState } from 'react';

export default function TextareaFieldExample() {
  const [message, setMessage] = useState('');
  const [checked, setChecked] = useState(false);
  // Check only after the user leaves the field. An empty string means no error.
  const error =
    checked && message !== '' && message.trim().length < 10
      ? 'Write at least 10 characters so we know what you need.'
      : '';
  return (
    <Stack style={{ gap: '1.5rem', maxWidth: '28rem' }}>
      <TextareaField
        label="Message (required)"
        name="message"
        rows={5}
        maxLength={500}
        required
        description="Up to 500 characters. Nothing you type is sent or stored."
        value={message}
        onValueChange={setMessage}
        onBlur={() => setChecked(true)}
        errorMessage={error}
      />
      <TextareaField label="Note (small)" name="note" size="sm" rows={2} />
      <TextareaField
        label="Terms summary (read-only)"
        name="summary"
        readOnly
        defaultValue={
          'We use personal data only for the stated purpose.\nSee the terms for details.'
        }
      />
      <TextareaField
        label="Delivery note (disabled)"
        disabled
        defaultValue="Leave at the door"
      />
    </Stack>
  );
}
