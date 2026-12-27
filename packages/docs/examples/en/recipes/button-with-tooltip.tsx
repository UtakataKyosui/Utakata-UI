import { Button, Flex, Stack, Tooltip } from '@utakata-ui/react';
import { useState } from 'react';

export default function ButtonWithTooltipExample() {
  const [message, setMessage] = useState('');

  return (
    <Tooltip.Provider>
      <Stack g="1rem">
        <Flex g="0.75rem" fxw="wrap" ai="center">
          {/* Name an icon-only button with aria-label; the tooltip shows that name visually. */}
          <Tooltip.Root>
            <Tooltip.Trigger
              render={
                <Button
                  isIconOnly
                  isSquare
                  variant="outline"
                  aria-label="Save draft"
                  onClick={() => setMessage('Draft saved.')}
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
                <Tooltip.Popup>Save draft</Tooltip.Popup>
              </Tooltip.Positioner>
            </Tooltip.Portal>
          </Tooltip.Root>
          {/* On a button with text, the tooltip is an extra description, not the name. */}
          <Tooltip.Root>
            <Tooltip.Trigger
              render={
                <Button
                  variant="outline"
                  onClick={() => setMessage('Draft duplicated.')}
                />
              }
            >
              Duplicate draft
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Positioner sideOffset={6}>
                <Tooltip.Popup>
                  Creates a new draft from the current content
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
