import { Button, Flex, Stack, Tooltip } from '@utakata-ui/react';
import { useState } from 'react';

export default function ButtonWithTooltipExample() {
  const [message, setMessage] = useState('');

  return (
    <Tooltip.Provider>
      <Stack g="1rem">
        <Flex g="0.75rem" fxw="wrap" ai="center">
          {/* アイコンだけのボタンは aria-label で名前を付け、ツールチップで見える形でも示します。 */}
          <Tooltip.Root>
            <Tooltip.Trigger
              render={
                <Button
                  isIconOnly
                  isSquare
                  variant="outline"
                  aria-label="下書きを保存"
                  onClick={() => setMessage('下書きを保存しました。')}
                />
              }
            >
              <svg
                aria-hidden="true"
                width="16"
                height="16"
                viewBox="0 0 16 16"
              >
                <path d="M2 2h9l3 3v9H2z" fill="none" stroke="currentColor" />
              </svg>
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Positioner sideOffset={6}>
                <Tooltip.Popup>下書きを保存</Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          </Tooltip.Root>
          {/* 文字のあるボタンでは、ツールチップは名前ではなく補足の説明です。 */}
          <Tooltip.Root>
            <Tooltip.Trigger
              render={
                <Button
                  variant="outline"
                  onClick={() => setMessage('下書きを複製しました。')}
                />
              }
            >
              下書きを複製
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Positioner sideOffset={6}>
                <Tooltip.Popup>
                  現在の内容から新しい下書きを作ります
                </Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          </Tooltip.Root>
        </Flex>
        <p role="status">{message}</p>
      </Stack>
    </Tooltip.Provider>
  );
}
