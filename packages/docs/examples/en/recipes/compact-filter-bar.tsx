import {
  Button,
  Field,
  Flex,
  Input,
  NativeSelect,
  Stack,
} from '@utakata-ui/react';
import { type MouseEvent, useState } from 'react';

export default function CompactFilterBarExample() {
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('all');
  const [message, setMessage] = useState('');

  function onFilter(event: MouseEvent) {
    event.preventDefault();
    setMessage(
      `Filter: ${keyword || 'no keyword'}, ${status === 'all' ? 'all' : 'open'}`,
    );
  }

  return (
    <form>
      <Stack g="1rem">
        {/* Use one size for controls in a row, and keep the labels even when compact. */}
        <Flex g="0.75rem" fxw="wrap" ai="end">
          <Field.Root name="keyword">
            <Field.Label>Keyword</Field.Label>
            <Input
              size="sm"
              type="search"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
            />
          </Field.Root>
          <Field.Root name="status">
            <Field.Label>Status</Field.Label>
            <NativeSelect
              size="sm"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="all">All</option>
              <option value="open">Open</option>
            </NativeSelect>
          </Field.Root>
          <Button size="sm" type="submit" onClick={onFilter}>
            Apply filter
          </Button>
        </Flex>
        <p role="status">{message}</p>
      </Stack>
    </form>
  );
}
