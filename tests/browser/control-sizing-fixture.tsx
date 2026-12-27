import {
  ActionButton,
  Button,
  ButtonGroup,
  Field,
  IconButton,
  InputGroup,
  LinkButton,
} from '@utakata-ui/react';
import './control-sizing.css';

const longText =
  'Save every change to the workspace settings and notify the whole team';
const sizes = ['sm', 'md', 'lg'] as const;
const icon = (
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
    <path d="M3 8H13M8 3V13" stroke="currentColor" />
  </svg>
);

// Geometry fixture for the v2 sizing contract; one narrow column.
export function ControlSizingFixture() {
  return (
    <main className="control-sizing">
      <h1>Control sizing</h1>
      {sizes.map((size) => (
        <section key={size} aria-label={`Size ${size}`}>
          <Button size={size} data-probe={`text-${size}`}>
            Save
          </Button>
          <IconButton
            size={size}
            icon={icon}
            label={`Add ${size}`}
            data-probe={`icon-${size}`}
          />
          <Button
            size={size}
            isIconOnly
            isSquare
            aria-label={`Square ${size}`}
            data-probe={`square-${size}`}
          >
            {icon}
          </Button>
          <Field.Root>
            <Field.Label>Control {size}</Field.Label>
            <Field.Control controlSize={size} data-probe={`control-${size}`} />
          </Field.Root>
        </section>
      ))}
      <section aria-label="Shared button components">
        {sizes.map((size) => (
          <div key={size} className="control-sizing-row">
            <LinkButton size={size} href="#shared" data-probe={`link-${size}`}>
              Open
            </LinkButton>
            <ActionButton
              size={size}
              label="Add"
              startIcon={icon}
              data-probe={`action-${size}`}
            />
            <ButtonGroup aria-label={`Actions ${size}`}>
              <Button size={size} data-probe={`group-first-${size}`}>
                One
              </Button>
              <Button size={size} data-probe={`group-last-${size}`}>
                Two
              </Button>
            </ButtonGroup>
          </div>
        ))}
        <ButtonGroup aria-label="Workspace actions" data-probe="long-group">
          <Button>Save the workspace</Button>
          <Button>Discard all changes</Button>
          <Button>Notify the whole team</Button>
        </ButtonGroup>
      </section>
      <section aria-label="Widths">
        <div className="control-sizing-row">
          <Button data-probe="hug">Save</Button>
        </div>
        <Button width="fill" data-probe="fill">
          {longText}
        </Button>
        <div className="control-sizing-row">
          <Button width="fill" data-probe="row-fill">
            {longText}
          </Button>
          <Button variant="outline">Cancel</Button>
        </div>
        <Button w="10rem" data-probe="lism-w">
          Save
        </Button>
        <InputGroup.Root>
          <InputGroup.Addon align="block-end">
            <InputGroup.Button width="fill" data-probe="group-fill">
              Search
            </InputGroup.Button>
          </InputGroup.Addon>
        </InputGroup.Root>
      </section>
      <section aria-label="Controls">
        <div className="control-sizing-row">
          <Field.Root>
            <Field.Label>In a row</Field.Label>
            <Field.Control data-probe="row-control" />
          </Field.Root>
          <Button>Apply</Button>
        </div>
        <Field.Root>
          <Field.Label>Characters</Field.Label>
          <Field.Control size={20} controlSize="lg" data-probe="native-size" />
          <Field.Description>Native size is kept.</Field.Description>
        </Field.Root>
        <Field.Root>
          <Field.Label>Fixed</Field.Label>
          <Field.Control w="10rem" data-probe="fixed-control" />
        </Field.Root>
        <Field.Root className="control-sizing-choice">
          <Field.Label>Accept</Field.Label>
          <Field.Control type="checkbox" data-probe="checkbox" />
        </Field.Root>
        <Field.Root className="control-sizing-choice">
          <Field.Label>Choice</Field.Label>
          <Field.Control type="radio" data-probe="radio" />
        </Field.Root>
        <Field.Root invalid>
          <Field.Label>Notes</Field.Label>
          {/* The static markup lint cannot see Field.Label. */}
          <Field.Control
            render={<textarea aria-label="Notes" />}
            data-probe="textarea"
          />
          <Field.Description>Shown to the team.</Field.Description>
          <Field.Error match>Notes are required.</Field.Error>
        </Field.Root>
      </section>
    </main>
  );
}
