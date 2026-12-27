import { Button, Flex, Spinner } from '@utakata-ui/react';

export default function SpinnerExample() {
  return (
    <Flex style={{ gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
      <Spinner size="sm" label="Loading" />
      <Spinner label="Loading" />
      <Spinner size="lg" label="Uploading file" />
      <Button disabled>
        <Spinner size="sm" isDecorative />
        Saving
      </Button>
    </Flex>
  );
}
