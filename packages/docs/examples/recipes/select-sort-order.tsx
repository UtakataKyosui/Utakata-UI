import { Select, Stack } from '@utakata-ui/react';
import { useState } from 'react';

const orders = [
  { value: 'newest', label: '新しい順' },
  { value: 'price', label: '価格の安い順' },
  { value: 'name', label: '名前順' },
];

const products = [
  { name: '机', price: 12000, added: 2 },
  { name: '椅子', price: 8000, added: 3 },
  { name: '本棚', price: 9500, added: 1 },
];

function sorted(order: string) {
  return [...products].sort((a, b) =>
    order === 'price'
      ? a.price - b.price
      : order === 'name'
        ? a.name.localeCompare(b.name, 'ja')
        : b.added - a.added,
  );
}

export default function SelectSortOrderExample() {
  const [order, setOrder] = useState('newest');

  return (
    <Stack g="1rem" style={{ maxWidth: '20rem' }}>
      <Select.Root
        items={orders}
        value={order}
        onValueChange={(value) => setOrder(value ?? 'newest')}
      >
        <Select.Label>並べ替え</Select.Label>
        <Select.Trigger>
          <Select.Value />
          <Select.Icon />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner>
            <Select.Popup>
              <Select.List>
                {orders.map((item) => (
                  <Select.Item key={item.value} value={item.value}>
                    <Select.ItemText>{item.label}</Select.ItemText>
                    <Select.ItemIndicator>✓</Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      <ol aria-label="商品">
        {sorted(order).map((product) => (
          <li key={product.name}>
            {product.name}（{product.price.toLocaleString('ja')} 円）
          </li>
        ))}
      </ol>
    </Stack>
  );
}
