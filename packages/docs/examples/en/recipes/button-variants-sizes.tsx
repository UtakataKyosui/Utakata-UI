import { Button, Flex, Stack } from '@utakata-ui/react';

export default function ButtonVariantsSizesExample() {
  return (
    <Stack g="1.5rem">
      {/* Pick the variant by how important the action is. Keep one primary action. */}
      <Flex g="0.75rem" fxw="wrap" ai="center">
        <Button>Publish changes</Button>
        <Button variant="secondary">Save as draft</Button>
        <Button variant="outline">Preview</Button>
        <Button variant="ghost">Reset form</Button>
        <Button variant="link">Show history</Button>
      </Flex>
      <Flex g="0.75rem" fxw="wrap" ai="center">
        <Button variant="destructive">Delete project</Button>
      </Flex>
      {/* size changes the look and the target size, not the meaning. */}
      <Flex g="0.75rem" fxw="wrap" ai="center">
        <Button size="sm" variant="outline">
          Small button (sm)
        </Button>
        <Button size="md" variant="outline">
          Default button (md)
        </Button>
        <Button size="lg" variant="outline">
          Large button (lg)
        </Button>
      </Flex>
    </Stack>
  );
}
