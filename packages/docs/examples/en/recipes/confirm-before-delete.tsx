import { AlertDialog, Button } from '@utakata-ui/react';
import { useRef, useState } from 'react';

// Deterministic stand-in for your delete request: the first call fails.
function createFlakyRequest() {
  let attempts = 0;
  return async () => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    attempts += 1;
    if (attempts === 1) throw new Error('network');
  };
}

export default function ConfirmBeforeDeleteExample() {
  const removeFile = useRef(createFlakyRequest()).current;
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [deleted, setDeleted] = useState(false);

  async function confirm() {
    if (pending) return;
    setPending(true);
    setError('');
    try {
      await removeFile();
      setDeleted(true);
      setOpen(false);
    } catch {
      setError('The file could not be deleted. Try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <AlertDialog.Root
        open={open}
        onOpenChange={(next) => {
          if (!pending) setOpen(next);
        }}
      >
        <AlertDialog.Trigger render={<Button variant="outline" />}>
          Delete report.pdf
        </AlertDialog.Trigger>
        <AlertDialog.Portal>
          <AlertDialog.Backdrop />
          <AlertDialog.Popup>
            <AlertDialog.Title>Delete report.pdf?</AlertDialog.Title>
            <AlertDialog.Description>
              The file is permanently deleted and cannot be restored.
            </AlertDialog.Description>
            {error ? <p role="alert">{error}</p> : null}
            {/* Cancel comes first so it receives the initial focus. */}
            <AlertDialog.Close render={<Button variant="outline" />}>
              Cancel
            </AlertDialog.Close>
            <Button variant="destructive" disabled={pending} onClick={confirm}>
              {pending ? 'Deleting…' : 'Delete'}
            </Button>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
      <p role="status">{deleted ? 'report.pdf was deleted.' : ''}</p>
    </>
  );
}
