import { Button, Flex, Stack, Toast, useToastManager } from '@utakata-ui/react';
import { useState } from 'react';

function ToastList() {
  const { toasts } = useToastManager();
  return toasts.map((toast) => (
    <Toast.Root key={toast.id} toast={toast}>
      <Toast.Content>
        <Toast.Title />
        <Toast.Description />
        <Toast.Action />
        <Toast.Close>Close</Toast.Close>
      </Toast.Content>
    </Toast.Root>
  ));
}

function Message() {
  const manager = useToastManager();
  const [archived, setArchived] = useState(false);

  function archive() {
    setArchived(true);
    const id = manager.add({
      title: 'Archived',
      description: '“Meeting notes” was moved.',
      // A toast with an action does not close by itself.
      timeout: 0,
      actionProps: {
        children: 'Undo',
        onClick: () => {
          setArchived(false);
          manager.close(id);
        },
      },
    });
  }

  return (
    <Flex g="0.75rem" ai="center" fxw="wrap">
      <span>Meeting notes{archived ? ' (archived)' : ''}</span>
      {/* The same action stays on the page after the toast is closed. */}
      <Button
        variant="outline"
        size="sm"
        onClick={() => (archived ? setArchived(false) : archive())}
      >
        {archived ? 'Move to inbox' : 'Archive'}
      </Button>
    </Flex>
  );
}

export default function UndoNotificationExample() {
  return (
    <Toast.Provider>
      <Stack>
        <Message />
      </Stack>
      <Toast.Portal>
        <Toast.Viewport aria-label="Notifications">
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}
