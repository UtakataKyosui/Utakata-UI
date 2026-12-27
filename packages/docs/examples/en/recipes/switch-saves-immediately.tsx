import { Alert, Field, Stack, Switch } from '@utakata-ui/react';
import { useRef, useState } from 'react';

// Deterministic stand-in for your settings request: the first call fails.
function createFlakySave() {
  let attempts = 0;
  return async () => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    attempts += 1;
    if (attempts === 1) throw new Error('network');
  };
}

export default function SwitchSavesImmediatelyExample() {
  const save = useRef(createFlakySave()).current;
  const [enabled, setEnabled] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onChange(next: boolean) {
    // Show the new value at once and go back if it cannot be saved.
    setEnabled(next);
    setError(null);
    setSaving(true);
    try {
      await save();
    } catch {
      setEnabled(!next);
      setError(
        'The notification setting was not saved and has been restored. Try again.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack g="1rem">
      <Field.Root name="notifications">
        <Stack g="0.25rem">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {/* readOnly while saving blocks a second change and keeps focus. */}
            <Switch.Root
              checked={enabled}
              readOnly={saving}
              onCheckedChange={onChange}
            >
              <Switch.Thumb />
            </Switch.Root>
            <Field.Label>Email notifications</Field.Label>
          </div>
          <Field.Description>Saved as soon as you switch it.</Field.Description>
        </Stack>
      </Field.Root>
      <Alert.Feedback variant="destructive" message={error} />
    </Stack>
  );
}
