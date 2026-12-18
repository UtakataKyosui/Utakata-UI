import { Button, Dialog, Field, Flex, Input, Stack } from '@utakata-ui/react';
import { type MouseEvent, useRef, useState } from 'react';

// Deterministic stand-in for your save request.
const save = () => new Promise<void>((resolve) => setTimeout(resolve, 300));

export default function DialogFormExample() {
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('Utakata');
  const [draft, setDraft] = useState(name);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  // Pressing Enter in the input also clicks the Save button.
  async function onSave(event: MouseEvent) {
    event.preventDefault();
    if (saving) return;
    const value = draft.trim();
    if (!value) {
      setError('Enter a display name.');
      input.current?.focus();
      return;
    }
    setSaving(true);
    await save();
    setSaving(false);
    setName(value);
    setMessage(`Display name changed to “${value}”.`);
    setOpen(false);
  }

  return (
    <Stack g="1rem" ai="start">
      <p>Current display name: {name}</p>
      <Dialog.Root
        open={open}
        onOpenChange={(next) => {
          if (saving) return;
          if (next) {
            // Start each edit from the saved value; cancelled input is discarded.
            setDraft(name);
            setError('');
            setMessage('');
          }
          setOpen(next);
        }}
      >
        <Dialog.Trigger render={<Button variant="outline" />}>
          Change display name
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Backdrop />
          <Dialog.Popup>
            <form noValidate>
              <Stack g="1rem">
                <Dialog.Title>Change display name</Dialog.Title>
                <Field.Root name="display-name" invalid={Boolean(error)}>
                  <Field.Label>Display name</Field.Label>
                  <Input
                    ref={input}
                    required
                    autoComplete="nickname"
                    value={draft}
                    onChange={(event) => {
                      setDraft(event.target.value);
                      setError('');
                    }}
                  />
                  <Field.Error match={Boolean(error)}>{error}</Field.Error>
                </Field.Root>
                <Flex g="0.75rem" fxw="wrap">
                  <Dialog.Close
                    disabled={saving}
                    render={<Button variant="outline" />}
                  >
                    Cancel
                  </Dialog.Close>
                  <Button
                    type="submit"
                    disabled={saving}
                    focusableWhenDisabled
                    onClick={onSave}
                  >
                    {saving ? 'Saving…' : 'Save'}
                  </Button>
                </Flex>
              </Stack>
            </form>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      <p role="status">{message}</p>
    </Stack>
  );
}
