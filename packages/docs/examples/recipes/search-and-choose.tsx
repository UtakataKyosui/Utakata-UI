import { Button, Combobox, Field, Stack } from '@utakata-ui/react';
import { useRef, useState } from 'react';

type City = { value: string; label: string };

const cities: City[] = [
  { value: 'sapporo', label: '札幌' },
  { value: 'sendai', label: '仙台' },
  { value: 'kyoto', label: '京都' },
  { value: 'fukuoka', label: '福岡' },
];

export default function SearchAndChooseExample() {
  const input = useRef<HTMLInputElement>(null);
  const [city, setCity] = useState<City | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  return (
    <Stack g="1rem" ai="start" style={{ maxWidth: '20rem' }}>
      <Field.Root name="city" invalid={Boolean(error)}>
        <Field.Label>お届け先の都市</Field.Label>
        <Combobox.Root
          items={cities}
          value={city}
          onValueChange={(value) => {
            setCity(value);
            setError('');
            setMessage('');
          }}
        >
          <Combobox.InputGroup>
            <Combobox.Input ref={input} />
            <Combobox.Clear aria-label="選択を解除" />
            <Combobox.Trigger>候補を表示</Combobox.Trigger>
          </Combobox.InputGroup>
          <Combobox.Portal>
            <Combobox.Positioner>
              <Combobox.Popup>
                <Combobox.Empty>
                  該当する都市がありません。別の名前で検索してください。
                </Combobox.Empty>
                <Combobox.List>
                  {(item: City) => (
                    <Combobox.Item key={item.value} value={item}>
                      {item.label}
                      <Combobox.ItemIndicator />
                    </Combobox.Item>
                  )}
                </Combobox.List>
              </Combobox.Popup>
            </Combobox.Positioner>
          </Combobox.Portal>
        </Combobox.Root>
        <Field.Description>
          都市名の一部を入力し、候補から選びます。
        </Field.Description>
        <Field.Error match={Boolean(error)}>{error}</Field.Error>
      </Field.Root>
      <Button
        onClick={() => {
          // 入力した文字ではなく、候補から選んだ値で判定します。
          if (!city) {
            setError('都市を候補から選んでください。');
            input.current?.focus();
            return;
          }
          setMessage(`${city.label}へお届けします。`);
        }}
      >
        お届け先を決定
      </Button>
      <p role="status">{message}</p>
    </Stack>
  );
}
