import { Button, Spinner, Stack } from '@utakata-ui/react';
import { useState } from 'react';

// Deterministic stand-in for your publish request.
const publish = () => new Promise<void>((resolve) => setTimeout(resolve, 800));

export default function ButtonPendingExample() {
  const [status, setStatus] = useState<'idle' | 'publishing' | 'published'>(
    'idle',
  );
  const publishing = status === 'publishing';

  async function onPublish() {
    if (publishing) return;
    setStatus('publishing');
    await publish();
    setStatus('published');
  }

  return (
    <Stack g="1rem" ai="start">
      {/* focusableWhenDisabled keeps focus on the button while it is busy. */}
      <Button disabled={publishing} focusableWhenDisabled onClick={onPublish}>
        {publishing ? (
          <>
            <Spinner size="sm" isDecorative />
            Publishing…
          </>
        ) : (
          'Publish article'
        )}
      </Button>
      <p role="status">
        {publishing
          ? 'Publishing the article…'
          : status === 'published'
            ? 'Article published.'
            : ''}
      </p>
    </Stack>
  );
}
