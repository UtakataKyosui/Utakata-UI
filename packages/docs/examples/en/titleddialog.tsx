import { Button, TextField, TitledDialog } from '@utakata-ui/react';
import { useState } from 'react';

// A general dialog that requires its title, body and close button text.
export default function TitledDialogExample() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('Utakata');
  const [draft, setDraft] = useState(name);

  return (
    <>
      <TitledDialog
        open={open}
        onOpenChange={(next) => {
          if (next) setDraft(name);
          setOpen(next);
        }}
        trigger={<Button variant="outline">Edit profile</Button>}
        title="Edit profile"
        description="Your display name is visible to your team."
        closeLabel="Cancel"
        actions={
          <Button
            onClick={() => {
              setName(draft);
              setOpen(false);
            }}
          >
            Save
          </Button>
        }
      >
        <TextField
          label="Display name"
          value={draft}
          onValueChange={setDraft}
        />
      </TitledDialog>
      <p role="status">Display name: {name}</p>
    </>
  );
}
