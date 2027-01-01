import { Button, Combobox, Field, Stack } from '@utakata-ui/react';
import { useRef, useState } from 'react';

type City = { value: string; label: string };

const cities: City[] = [
  { value: 'sapporo', label: 'Sapporo' },
  { value: 'sendai', label: 'Sendai' },
  { value: 'kyoto', label: 'Kyoto' },
  { value: 'fukuoka', label: 'Fukuoka' },
];

export default function SearchAndChooseExample() {
  const input = useRef<HTMLInputElement>(null);
  const [city, setCity] = useState<City | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  return (
    <Stack g="1rem" ai="start" style={{ maxWidth: '20rem' }}>
      <Field.Root name="city" invalid={Boolean(error)}>
        <Field.Label>Delivery city</Field.Label>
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
            <Combobox.Clear aria-label="Clear selection" />
            <Combobox.Trigger>Show options</Combobox.Trigger>
          </Combobox.InputGroup>
          <Combobox.Portal>
            <Combobox.Positioner>
              <Combobox.Popup>
                <Combobox.Empty>
                  No matching city. Try another name.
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
          Type part of a name, then choose from the options.
        </Field.Description>
        <Field.Error match={Boolean(error)}>{error}</Field.Error>
      </Field.Root>
      <Button
        onClick={() => {
          // Check the chosen option, not the typed text.
          if (!city) {
            setError('Choose a city from the options.');
            input.current?.focus();
            return;
          }
          setMessage(`Delivering to ${city.label}.`);
        }}
      >
        Use this city
      </Button>
      <p role="status">{message}</p>
    </Stack>
  );
}
