import type { ReactNode } from 'react';
import {
  Alert,
  Button,
  type ButtonProps,
  ConfirmDialog,
  Input,
  InputGroup,
  ScrollArea,
  Sidebar,
  TextField,
  type TextFieldProps,
  ToggleGroup,
  type ToggleProps,
} from '../../packages/react/src/index.js';
import { coverage } from './coverage.js';

/** Marks the element that one registered value of a public prop renders. */
function Case({
  prop,
  value,
  children,
}: {
  prop: string;
  value: string;
  children: ReactNode;
}) {
  return (
    <div data-prop={prop} data-value={value}>
      {children}
    </div>
  );
}

const valuesOf = <T extends string>(registered: Record<T, string>) =>
  Object.keys(registered) as T[];

const alert = coverage.Alert.props;
const inputGroup = coverage.InputGroup.props;
const sidebar = coverage.Sidebar.props;
const toggleGroup = coverage.ToggleGroup.props;

const actionCases = (
  part: string,
  props: { variant: Record<string, string>; size: Record<string, string> },
) => [
  ...valuesOf(props.variant).map((value) => ({
    prop: `${part}.variant`,
    value,
    props: { variant: value } as Pick<ButtonProps, 'variant'>,
  })),
  ...valuesOf(props.size).map((value) => ({
    prop: `${part}.size`,
    value,
    props: { size: value } as Pick<ButtonProps, 'size'>,
  })),
];

const toggleCases = [
  ...valuesOf(toggleGroup['Item.variant']).map((value) => ({
    prop: 'ToggleGroup.Item.variant',
    value,
    props: { variant: value } as Pick<ToggleProps, 'variant'>,
  })),
  ...valuesOf(toggleGroup['Item.size']).map((value) => ({
    prop: 'ToggleGroup.Item.size',
    value,
    props: { size: value } as Pick<ToggleProps, 'size'>,
  })),
];

/**
 * Renders every enumerated prop value that no manifest axis measures. The
 * values come from the reviewed registry, never from the public types.
 */
export function PublicPropsFixture() {
  return (
    <main>
      <h1>Public prop values</h1>
      {valuesOf(alert['Root.role']).map((role) => (
        <Case key={role} prop="Alert.Root.role" value={role}>
          <Alert.Root role={role}>
            <Alert.Title>Root {role}</Alert.Title>
          </Alert.Root>
        </Case>
      ))}
      {valuesOf(alert['Feedback.role']).map((role) => (
        <Case key={role} prop="Alert.Feedback.role" value={role}>
          <Alert.Feedback role={role} message={`Feedback ${role}`} />
        </Case>
      ))}
      {valuesOf(alert['Feedback.variant']).map((variant) => (
        <Case key={variant} prop="Alert.Feedback.variant" value={variant}>
          <Alert.Feedback variant={variant} message={`Feedback ${variant}`} />
        </Case>
      ))}
      {valuesOf(coverage.ConfirmDialog.props.variant).map((variant) => (
        <Case key={variant} prop="ConfirmDialog.variant" value={variant}>
          <ConfirmDialog
            trigger={<Button variant="outline">Open {variant} dialog</Button>}
            title={`Apply the ${variant} action?`}
            description="The change takes effect immediately."
            cancelLabel="Cancel"
            confirmLabel="Apply"
            errorMessage="The change could not be applied."
            variant={variant}
            onConfirm={() => {}}
          />
        </Case>
      ))}
      {actionCases('InputGroup.Button', {
        variant: inputGroup['Button.variant'],
        size: inputGroup['Button.size'],
      }).map(({ prop, value, props }) => (
        <Case key={prop + value} prop={prop} value={value}>
          <InputGroup.Root>
            <Input aria-label={`${prop} ${value}`} />
            <InputGroup.Addon align="inline-end">
              <InputGroup.Button {...props}>Search {value}</InputGroup.Button>
            </InputGroup.Addon>
          </InputGroup.Root>
        </Case>
      ))}
      <Sidebar.Provider>
        <Sidebar.Root aria-label="Prop value navigation">
          <Sidebar.Content>Navigation</Sidebar.Content>
        </Sidebar.Root>
        <div>
          {actionCases('Sidebar.Trigger', {
            variant: sidebar['Trigger.variant'],
            size: sidebar['Trigger.size'],
          }).map(({ prop, value, props }) => (
            <Case key={prop + value} prop={prop} value={value}>
              <Sidebar.Trigger {...props}>Navigation {value}</Sidebar.Trigger>
            </Case>
          ))}
        </div>
      </Sidebar.Provider>
      {valuesOf(coverage.ScrollArea.props.scrollbar).map((scrollbar) => (
        <Case key={scrollbar} prop="ScrollArea.scrollbar" value={scrollbar}>
          <ScrollArea
            aria-label={`Scrollbar ${scrollbar}`}
            scrollbar={scrollbar}
            style={{ maxBlockSize: '4rem' }}
          >
            <p style={{ minBlockSize: '12rem' }}>Long content</p>
          </ScrollArea>
        </Case>
      ))}
      {valuesOf(coverage.TextField.props.type).map((type) => (
        <Case key={type} prop="TextField.type" value={type}>
          <TextField
            label={`Value ${type}`}
            type={type satisfies TextFieldProps['type']}
          />
        </Case>
      ))}
      {toggleCases.map(({ prop, value, props }) => (
        <Case key={prop + value} prop={prop} value={value}>
          <ToggleGroup.Root aria-label={`${prop} ${value}`}>
            <ToggleGroup.Item value="one" {...props}>
              Option {value}
            </ToggleGroup.Item>
          </ToggleGroup.Root>
        </Case>
      ))}
    </main>
  );
}
