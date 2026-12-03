import { Button, Flex, Stack } from '@utakata-ui/react';
import { useState } from 'react';

// 保存リクエストの代わりとなる、結果が決まっているモックです。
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
          aria-label="保存"
          disabled={status === 'saving'}
          onClick={onSave}
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
            <path d="M2 2h9l3 3v9H2z" fill="none" stroke="currentColor" />
          </svg>
        </Button>
        <Button disabled={status === 'saving'} onClick={onSave}>
          {status === 'saving' ? '保存中…' : '保存'}
        </Button>
      </Flex>
      <p role="status">
        {status === 'saving'
          ? '保存中…'
          : status === 'saved'
            ? '保存しました。'
            : ''}
      </p>
    </Stack>
  );
}
