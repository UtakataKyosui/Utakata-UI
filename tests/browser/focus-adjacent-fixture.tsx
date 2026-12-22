import {
  Button,
  ButtonGroup,
  Flex,
  Stack,
} from '../../packages/react/src/index.js';

const neighbours = (name: string) => (
  <>
    <Button>{name} first</Button>
    <Button>{name} middle</Button>
    <Button>{name} last</Button>
  </>
);

// Primary buttons that touch: nothing but the indicator separates them.
export function FocusAdjacentFixture() {
  return (
    <main className="fixture-focus-adjacent">
      <h1>Adjacent focus</h1>
      <ButtonGroup aria-label="Horizontal">{neighbours('Row')}</ButtonGroup>
      <ButtonGroup aria-label="Vertical" orientation="vertical">
        {neighbours('Column')}
      </ButtonGroup>
      <Stack g="0">
        <div>
          <Button w="100%">Stacked first</Button>
        </div>
        <div>
          <Button w="100%">Stacked middle</Button>
        </div>
        <div>
          <Button w="100%">Stacked last</Button>
        </div>
      </Stack>
      <Flex g="0">
        <Button>Before outline</Button>
        <Button variant="outline">Outline between</Button>
        <Button variant="destructive">Destructive between</Button>
        <Button>After destructive</Button>
      </Flex>
    </main>
  );
}
