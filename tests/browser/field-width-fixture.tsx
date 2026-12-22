import {
  Button,
  DatePicker,
  Field,
  Flex,
  Input,
  InputGroup,
  NativeSelect,
  Textarea,
  TextareaField,
  TextField,
} from '../../packages/react/src/index.js';

const longOption = 'A deliberately long option label that sets the width';

// Each `data-narrow` box is narrower than the 20 character intrinsic width of
// a text input, as a Dialog is at 320 CSS px.
export function FieldWidthFixture() {
  return (
    <main>
      <h1>Field widths</h1>
      <div data-narrow="Field.Control">
        <Field.Root>
          <Field.Label>Control</Field.Label>
          <Field.Control />
        </Field.Root>
      </div>
      <div data-narrow="Field.Control textarea">
        <Field.Root>
          <Field.Label>Control textarea</Field.Label>
          <Field.Control render={<textarea aria-label="Control textarea" />} />
        </Field.Root>
      </div>
      <div data-narrow="Input">
        <Field.Root>
          <Field.Label>Input</Field.Label>
          <Input />
        </Field.Root>
      </div>
      <div data-narrow="Textarea">
        <Field.Root>
          <Field.Label>Textarea</Field.Label>
          <Textarea />
        </Field.Root>
      </div>
      <div data-narrow="NativeSelect">
        <Field.Root>
          <Field.Label>Native select</Field.Label>
          <NativeSelect>
            <option>{longOption}</option>
          </NativeSelect>
        </Field.Root>
      </div>
      <div data-narrow="InputGroup">
        <Field.Root>
          <Field.Label>Group</Field.Label>
          <InputGroup.Root>
            <InputGroup.Addon>
              <InputGroup.Text>https://</InputGroup.Text>
            </InputGroup.Addon>
            <Input />
          </InputGroup.Root>
        </Field.Root>
      </div>
      <div data-narrow="TextField">
        <TextField label="Text field" />
      </div>
      <div data-narrow="TextareaField">
        <TextareaField label="Textarea field" />
      </div>
      <div data-narrow="DatePicker">
        <DatePicker label="Date" />
      </div>

      {/* Widths a consumer chose on purpose, wider than the narrow box. */}
      <div data-narrow="consumer widths">
        <Field.Root>
          <Field.Label>Class width</Field.Label>
          <Field.Control className="fixture-wide" data-width="class" />
        </Field.Root>
        <Field.Root>
          <Field.Label>Style width</Field.Label>
          <Field.Control style={{ width: 240 }} data-width="style" />
        </Field.Root>
        <Field.Root>
          <Field.Label>Lism width</Field.Label>
          <Field.Control w="240px" data-width="lism" />
        </Field.Root>
        <Field.Root>
          <Field.Label>Class narrow</Field.Label>
          <Field.Control className="fixture-small" data-width="small" />
        </Field.Root>
      </div>

      {/* Inline and flex use keep the intrinsic width while there is room. */}
      <div data-flow="inline">
        <span>Before </span>
        <Field.Control aria-label="Inline control" />
      </div>
      <Flex g="0.5rem" data-flow="row">
        <Field.Root>
          <Field.Label>Row control</Field.Label>
          <Field.Control />
        </Field.Root>
        <Button>Search</Button>
      </Flex>
      <Flex g="0.5rem" data-flow="row-control">
        <Field.Control aria-label="Flex control" />
        <Button>Go</Button>
      </Flex>
    </main>
  );
}
