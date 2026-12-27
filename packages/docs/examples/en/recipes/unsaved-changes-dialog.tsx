import {
  AlertDialog,
  Button,
  Flex,
  Stack,
  TextareaField,
} from '@utakata-ui/react';
import { useRef, useState } from 'react';

export default function UnsavedChangesDialogExample() {
  const heading = useRef<HTMLParagraphElement>(null);
  const [saved, setSaved] = useState('');
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState(true);
  const [asking, setAsking] = useState(false);

  function leave() {
    setAsking(false);
    setEditing(false);
    // Without changes no dialog opens, so move focus here too.
    heading.current?.focus();
  }

  return (
    <Stack g="1rem" ai="start" style={{ maxWidth: '28rem' }}>
      <p ref={heading} tabIndex={-1}>
        {editing
          ? 'You are editing a note.'
          : `Saved note: ${saved || '(empty)'}`}
      </p>
      {editing ? (
        <>
          <TextareaField
            label="Note"
            name="note"
            value={draft}
            onValueChange={setDraft}
          />
          <Button
            variant="outline"
            onClick={() => (draft === saved ? leave() : setAsking(true))}
          >
            Finish editing
          </Button>
        </>
      ) : (
        <Button
          variant="outline"
          onClick={() => {
            setDraft(saved);
            setEditing(true);
          }}
        >
          Edit note
        </Button>
      )}
      {/* There are three choices, so compose AlertDialog instead of using ConfirmDialog. */}
      <AlertDialog.Root open={asking} onOpenChange={setAsking}>
        <AlertDialog.Portal>
          <AlertDialog.Backdrop />
          <AlertDialog.Popup finalFocus={editing ? true : heading}>
            <Stack g="1rem">
              <AlertDialog.Title>Save your changes?</AlertDialog.Title>
              <AlertDialog.Description>
                If you leave without saving, your text is lost.
              </AlertDialog.Description>
              <Flex g="0.75rem" fxw="wrap">
                {/* The choice that loses nothing comes first and gets the initial focus. */}
                <AlertDialog.Close render={<Button variant="outline" />}>
                  Keep editing
                </AlertDialog.Close>
                <Button
                  onClick={() => {
                    setSaved(draft);
                    leave();
                  }}
                >
                  Save and leave
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => {
                    setDraft(saved);
                    leave();
                  }}
                >
                  Discard changes
                </Button>
              </Flex>
            </Stack>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </Stack>
  );
}
