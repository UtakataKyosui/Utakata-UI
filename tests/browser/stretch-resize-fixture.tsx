import {
  Alert,
  Button,
  Card,
  Empty,
  Field,
  LinkButton,
  RadioGroup,
} from '../../packages/react/src/index.js';

const long =
  'Save every change to the workspace settings and notify the whole team';

// The library's own grids. Their rows stretch the children, which WebKit fails
// to re-measure when the width shrinks after the first layout.
export function StretchResizeFixture() {
  return (
    <main className="stretch-resize">
      <h1>Stretched controls after a resize</h1>
      <RadioGroup.Root aria-label="Notification">
        <RadioGroup.Item value="all" data-probe="RadioGroup.Item">
          <RadioGroup.Indicator />
          {long}
        </RadioGroup.Item>
      </RadioGroup.Root>
      <Field.Root>
        <Button data-probe="Button in Field.Root">{long}</Button>
      </Field.Root>
      <Alert.Root>
        <Alert.Title>Unsaved changes</Alert.Title>
        <Button data-probe="Button in Alert.Root">{long}</Button>
      </Alert.Root>
      <Empty.Root>
        <Empty.Title level="2">No records</Empty.Title>
        <LinkButton href="#records" data-probe="LinkButton in Empty.Root">
          {long}
        </LinkButton>
      </Empty.Root>
      <Card.Root>
        <Card.Header>
          <Card.Title level="2">Workspace</Card.Title>
          <Button data-probe="Button in Card.Header">{long}</Button>
        </Card.Header>
      </Card.Root>
    </main>
  );
}
