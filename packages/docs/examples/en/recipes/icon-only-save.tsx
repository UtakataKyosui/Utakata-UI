import { Button, Flex, Stack } from '@utakata-ui/react';
import { useState } from 'react';

// Deterministic stand-in for your save request.
const save = () => new Promise<void>((resolve) => setTimeout(resolve, 600));

export default function IconOnlySaveExample() {
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  async function onSave() {
    if (status === 'saving') return;
    setStatus('saving');
    await save();
    setStatus('saved');
  }

  return (
    <Stack g="1rem">
      <Flex g="0.75rem" ai="center">
        <Button
          iconOnly
          square
          variant="outline"
          aria-label="Save"
          disabled={status === 'saving'}
          onClick={onSave}
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
            <path d="M2 2h9l3 3v9H2z" fill="none" stroke="currentColor" />
          </svg>
        </Button>
        <Button disabled={status === 'saving'} onClick={onSave}>
          {status === 'saving' ? 'Saving…' : 'Save'}
        </Button>
      </Flex>
      <p role="status">
        {status === 'saving' ? 'Saving…' : status === 'saved' ? 'Saved.' : ''}
      </p>
    </Stack>
  );
}
