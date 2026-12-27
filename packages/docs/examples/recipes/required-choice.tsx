import { Button, RadioGroup, Stack } from '@utakata-ui/react';
import { useId, useRef, useState } from 'react';

const methods = [
  { value: 'standard', label: '通常配送（3〜5 日、無料）' },
  { value: 'express', label: 'お急ぎ便（翌日、500 円）' },
  { value: 'pickup', label: '店舗で受け取る（無料）' },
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
        <p id={labelId}>配送方法（必須）</p>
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
        {missing ? (
          <p id={errorId}>エラー: 配送方法を選んでください。</p>
        ) : null}
      </Stack>
      <Button
        onClick={() => {
          const chosen = methods.find((item) => item.value === method);
          if (!chosen) {
            setMissing(true);
            firstItem.current?.focus();
            return;
          }
          setMessage(`${chosen.label}で進みます。`);
        }}
      >
        支払いへ進む
      </Button>
      <p role="status">{message}</p>
    </Stack>
  );
}
