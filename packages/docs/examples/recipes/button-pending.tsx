import { Button, Spinner, Stack } from '@utakata-ui/react';
import { useState } from 'react';

// 公開リクエストの代わりとなる、結果が決まっているモックです。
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
      {/* focusableWhenDisabled で、処理中もボタンからフォーカスが外れないようにします。 */}
      <Button disabled={publishing} focusableWhenDisabled onClick={onPublish}>
        {publishing ? (
          <>
            <Spinner size="sm" isDecorative />
            公開中…
          </>
        ) : (
          '記事を公開'
        )}
      </Button>
      <p role="status">
        {publishing
          ? '記事を公開しています…'
          : status === 'published'
            ? '記事を公開しました。'
            : ''}
      </p>
    </Stack>
  );
}
