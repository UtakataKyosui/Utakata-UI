import { Button, Checkbox, Stack } from '@utakata-ui/react';
import { useState } from 'react';

const files = ['report.pdf', 'budget.xlsx', 'photo.png'];
const row = { display: 'flex', alignItems: 'center', gap: '0.5rem' };

export default function SelectAllItemsExample() {
  const [selected, setSelected] = useState<string[]>(['report.pdf']);
  const [message, setMessage] = useState('');
  const all = selected.length === files.length;

  return (
    <Stack g="1rem" ai="start">
      <fieldset>
        <legend>ダウンロードするファイル</legend>
        <Stack g="0.5rem">
          <label style={row}>
            {/* 一部だけ選ばれているときは indeterminate で「混在」を伝えます。 */}
            <Checkbox.Root
              checked={all}
              indeterminate={selected.length > 0 && !all}
              onCheckedChange={(checked) => setSelected(checked ? files : [])}
            >
              <Checkbox.Indicator />
            </Checkbox.Root>
            すべて選択
          </label>
          {files.map((file) => (
            <label key={file} style={row}>
              <Checkbox.Root
                name="files"
                value={file}
                checked={selected.includes(file)}
                onCheckedChange={(checked) =>
                  setSelected((current) =>
                    checked
                      ? [...current, file]
                      : current.filter((name) => name !== file),
                  )
                }
              >
                <Checkbox.Indicator />
              </Checkbox.Root>
              {file}
            </label>
          ))}
        </Stack>
      </fieldset>
      <Button
        disabled={selected.length === 0}
        onClick={() =>
          setMessage(`${selected.length} 件のダウンロードを始めました。`)
        }
      >
        選択したファイルをダウンロード
      </Button>
      <p role="status">{message}</p>
    </Stack>
  );
}
