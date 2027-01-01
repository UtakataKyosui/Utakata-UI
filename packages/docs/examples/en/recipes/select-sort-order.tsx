import { Select, Stack } from '@utakata-ui/react';
import { useState } from 'react';

const orders = [
  { value: 'newest', label: 'Newest first' },
  { value: 'price', label: 'Lowest price first' },
  { value: 'name', label: 'By name' },
];

const products = [
  { name: 'Desk', price: 120, added: 2 },
  { name: 'Chair', price: 80, added: 3 },
  { name: 'Bookshelf', price: 95, added: 1 },
];

function sorted(order: string) {
  return [...products].sort((a, b) =>
    order === 'price'
      ? a.price - b.price
      : order === 'name'
        ? a.name.localeCompare(b.name, 'en')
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
        <Select.Label>Sort products</Select.Label>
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
      <ol aria-label="Products">
        {sorted(order).map((product) => (
          <li key={product.name}>
            {product.name} (${product.price})
          </li>
        ))}
      </ol>
    </Stack>
  );
}
