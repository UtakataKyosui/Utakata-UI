import { Flex, IconButton } from '@utakata-ui/react';
import { useState } from 'react';

// 装飾アイコンです。名前は IconButton の label が受け持つため、aria 属性は不要です。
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

export default function IconButtonExample() {
  const [saved, setSaved] = useState(0);
  return (
    <Flex g="0.75rem" fxw="wrap" ai="center">
      <IconButton
        icon={<SaveIcon />}
        label="下書きを保存"
        variant="outline"
        onClick={() => setSaved((value) => value + 1)}
      />
      <IconButton icon={<SaveIcon />} label="保存（小）" size="sm" />
      <IconButton icon={<SaveIcon />} label="保存（大）" size="lg" />
      <IconButton icon={<SaveIcon />} label="保存（無効）" disabled />
      <p role="status">保存回数: {saved}</p>
    </Flex>
  );
}
