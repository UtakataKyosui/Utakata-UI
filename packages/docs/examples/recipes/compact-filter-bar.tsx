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
      `条件: ${keyword || 'キーワードなし'}、${status === 'all' ? 'すべて' : '未対応'}`,
    );
  }

  return (
    <form>
      <Stack g="1rem">
        {/* 同じ行の部品は size をそろえます。小さくてもラベルは省きません。 */}
        <Flex g="0.75rem" fxw="wrap" ai="end">
          <Field.Root name="keyword">
            <Field.Label>キーワード</Field.Label>
            <Input
              size="sm"
              type="search"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
            />
          </Field.Root>
          <Field.Root name="status">
            <Field.Label>状態</Field.Label>
            <NativeSelect
              size="sm"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="all">すべて</option>
              <option value="open">未対応</option>
            </NativeSelect>
          </Field.Root>
          <Button size="sm" type="submit" onClick={onFilter}>
            絞り込む
          </Button>
        </Flex>
        <p role="status">{message}</p>
      </Stack>
    </form>
  );
}
