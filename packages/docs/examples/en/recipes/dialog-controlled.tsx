import { Button, Dialog, Flex, Stack } from '@utakata-ui/react';
import { useState } from 'react';

type Member = { id: string; name: string; role: string; email: string };

const members: Member[] = [
  { id: 'aoi', name: 'Sakura Aoi', role: 'Editor', email: 'aoi@example.com' },
  { id: 'kudo', name: 'Ren Kudo', role: 'Viewer', email: 'kudo@example.com' },
];

export default function DialogControlledExample() {
  const [open, setOpen] = useState(false);
  const [member, setMember] = useState<Member | null>(null);

  return (
    <>
      <ul>
        {members.map((item) => (
          <li key={item.id}>
            <Flex g="0.75rem" ai="center" fxw="wrap">
              {item.name}
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setMember(item);
                  setOpen(true);
                }}
              >
                Details for {item.name}
              </Button>
            </Flex>
          </li>
        ))}
      </ul>
      {/* One dialog, opened and closed from your app state (open and the selected member). */}
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop />
          <Dialog.Popup>
            <Stack g="1rem">
              <Dialog.Title>{member?.name}</Dialog.Title>
              <Dialog.Description>
                Role: {member?.role} / Email: {member?.email}
              </Dialog.Description>
              <Dialog.Close render={<Button />}>Close</Dialog.Close>
            </Stack>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
