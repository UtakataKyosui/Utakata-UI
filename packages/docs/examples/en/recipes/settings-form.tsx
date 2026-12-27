import {
  Alert,
  Button,
  Stack,
  TextareaField,
  TextField,
} from '@utakata-ui/react';
import { type MouseEvent, useRef, useState } from 'react';

// Deterministic stand-in for your save request: the first call fails.
function createFlakySave() {
  let attempts = 0;
  return async () => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    attempts += 1;
    if (attempts === 1) throw new Error('network');
  };
}

type Errors = { name?: string; email?: string };

function validate(name: string, email: string): Errors {
  const errors: Errors = {};
  if (!name.trim()) errors.name = 'Enter a display name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    errors.email = 'Enter an address like name@example.com.';
  return errors;
}

export default function SettingsFormExample() {
  const save = useRef(createFlakySave()).current;
  const nameInput = useRef<HTMLInputElement>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [bio, setBio] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>(
    'idle',
  );
  const saving = status === 'saving';

  // Pressing Enter in an input also clicks the submit button.
  async function onSave(event: MouseEvent) {
    event.preventDefault();
    if (saving) return;
    const found = validate(name, email);
    setErrors(found);
    if (found.name || found.email) {
      setStatus('idle');
      // Go to the first field with an error.
      (found.name ? nameInput : emailInput).current?.focus();
      return;
    }
    setStatus('saving');
    try {
      await save();
      setStatus('saved');
    } catch {
      // The input stays in place, so the form can be sent again.
      setStatus('failed');
    }
  }

  return (
    <form noValidate>
      <Stack g="1rem" style={{ maxWidth: '28rem' }}>
        <TextField
          ref={nameInput}
          label="Display name (required)"
          name="display-name"
          autoComplete="nickname"
          required
          readOnly={saving}
          value={name}
          onValueChange={(value) => {
            setName(value);
            setErrors(({ name: _, ...rest }) => rest);
          }}
          error={errors.name ?? ''}
        />
        <TextField
          ref={emailInput}
          label="Email address (required)"
          type="email"
          name="email"
          autoComplete="email"
          required
          description="We send notifications here."
          readOnly={saving}
          value={email}
          onValueChange={(value) => {
            setEmail(value);
            setErrors(({ email: _, ...rest }) => rest);
          }}
          error={errors.email ?? ''}
        />
        <TextareaField
          label="About you (optional)"
          name="bio"
          maxLength={200}
          description="Up to 200 characters."
          readOnly={saving}
          value={bio}
          onValueChange={setBio}
        />
        <Button
          type="submit"
          disabled={saving}
          focusableWhenDisabled
          onClick={onSave}
        >
          {saving ? 'Saving…' : 'Save settings'}
        </Button>
        <Alert.Feedback
          variant={status === 'failed' ? 'destructive' : 'default'}
          message={
            status === 'failed'
              ? 'The settings could not be saved. Press “Save settings” again.'
              : status === 'saved'
                ? 'Settings saved.'
                : null
          }
        />
      </Stack>
    </form>
  );
}
