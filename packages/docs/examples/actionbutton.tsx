import { ActionButton, Flex } from '@utakata-ui/react';
import { useState } from 'react';

// 装飾アイコンです。名前は ActionButton の label（見える文字）が受け持ちます。
function SaveIcon() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="currentColor"
    >
      <path d="M2 2h9l3 3v9H2zM5 2v4h6V2M4 14v-4h8v4" />
    </svg>
  );
}

export default function ActionButtonExample() {
  const [saved, setSaved] = useState(0);
  return (
    <Flex g="0.75rem" fxw="wrap" ai="center">
      <ActionButton
        label="下書きを保存"
        startIcon={<SaveIcon />}
        onClick={() => setSaved((value) => value + 1)}
      />
      <ActionButton label="次へ" endIcon="→" variant="outline" />
      <ActionButton label="公開する" variant="secondary" size="sm" disabled />
      <p role="status">保存回数: {saved}</p>
    </Flex>
  );
}
