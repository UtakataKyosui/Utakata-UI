import { Stack, TextField } from '@utakata-ui/react';
import { useState } from 'react';

export default function TextFieldExample() {
  const [email, setEmail] = useState('');
  const [checked, setChecked] = useState(false);
  // Check only after the user leaves the field. An empty string means no error.
  const error =
    checked && email !== '' && !email.includes('@')
      ? 'Enter an address such as name@example.com.'
      : '';
  return (
    <Stack style={{ gap: '1.5rem', maxWidth: '28rem' }}>
      <TextField
        label="Email (required)"
        type="email"
        name="email"
        autoComplete="email"
        required
        description="Used only for receipts. Input is not submitted or saved."
        value={email}
        onValueChange={setEmail}
        onBlur={() => setChecked(true)}
        errorMessage={error}
      />
      <TextField
        label="Nickname (small)"
        name="nickname"
        autoComplete="nickname"
        size="sm"
      />
      <TextField
        label="Account ID (read-only)"
        name="account-id"
        readOnly
        defaultValue="utakata-001"
      />
      <TextField label="Name (disabled)" disabled defaultValue="Jane Doe" />
    </Stack>
  );
}
