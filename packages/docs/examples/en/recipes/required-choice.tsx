import { Button, RadioGroup, Stack } from '@utakata-ui/react';
import { useId, useRef, useState } from 'react';

const methods = [
  { value: 'standard', label: 'Standard (3–5 days, free)' },
  { value: 'express', label: 'Express (next day, $5)' },
  { value: 'pickup', label: 'Pick up in store (free)' },
];

export default function RequiredChoiceExample() {
  const labelId = useId();
  const errorId = useId();
  const firstItem = useRef<HTMLElement>(null);
  const [method, setMethod] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [message, setMessage] = useState('');

  return (
    <Stack g="1rem" ai="start">
      <Stack g="0.5rem">
        <p id={labelId}>Delivery method (required)</p>
        <RadioGroup.Root
          name="delivery"
          aria-labelledby={labelId}
          aria-describedby={missing ? errorId : undefined}
          aria-invalid={missing}
          required
          value={method}
          onValueChange={(value) => {
            setMethod(value as string);
            setMissing(false);
            setMessage('');
          }}
        >
          {methods.map((item, index) => (
            <RadioGroup.Item
              key={item.value}
              ref={index === 0 ? firstItem : undefined}
              value={item.value}
            >
              <RadioGroup.Indicator />
              {item.label}
            </RadioGroup.Item>
          ))}
        </RadioGroup.Root>
        {missing ? <p id={errorId}>Error: choose a delivery method.</p> : null}
      </Stack>
      <Button
        onClick={() => {
          const chosen = methods.find((item) => item.value === method);
          if (!chosen) {
            setMissing(true);
            firstItem.current?.focus();
            return;
          }
          setMessage(`Continuing with ${chosen.label}.`);
        }}
      >
        Continue to payment
      </Button>
      <p role="status">{message}</p>
    </Stack>
  );
}
