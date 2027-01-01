import { lazy, StrictMode, Suspense, useId, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Accordion,
  ActionButton,
  Alert,
  AlertDialog,
  Avatar,
  Badge,
  Breadcrumb,
  Button,
  ButtonGroup,
  Calendar,
  type CalendarDate,
  Card,
  Chart,
  Checkbox,
  Collapsible,
  Combobox,
  Command,
  ConfirmDialog,
  ContextMenu,
  DatePicker,
  Dialog,
  DirectionProvider,
  Drawer,
  DropdownMenu,
  Field,
  HoverCard,
  IconButton,
  Input,
  InputGroup,
  InputOTP,
  Item,
  Kbd,
  KbdGroup,
  LinkButton,
  Menubar,
  NativeSelect,
  NavigationMenu,
  Pagination,
  Popover,
  Progress,
  RadioGroup,
  Resizable,
  Select,
  Separator,
  Sheet,
  Sidebar,
  Skeleton,
  Slider,
  Spinner,
  Switch,
  Table,
  Tabs,
  Textarea,
  TextareaField,
  TextField,
  TitledDialog,
  Toast,
  Toggle,
  ToggleGroup,
  Tooltip,
  useToastManager,
} from '../../packages/react/src/index.js';
import { componentManifest } from '../../packages/react/src/metadata/manifest.js';
import { MenubarMenu } from '../../packages/react/src/tests/MenubarMenu.js';
import '../../packages/react/src/styles/styles.css';
import './fixture.css';
import { CarouselFixture, CarouselPage } from './carousel-fixture.js';
import { ControlSizingFixture } from './control-sizing-fixture.js';
import { EmptyFixture } from './empty-fixture.js';
import { FieldWidthFixture } from './field-width-fixture.js';
import { FocusAdjacentFixture } from './focus-adjacent-fixture.js';
import { FocusContrastFixture } from './focus-contrast-fixture.js';
import { InteractionFixture } from './interaction-fixture.js';
import { LayoutFixture } from './layout-fixture.js';
import { LismFixture } from './lism-fixture.js';
import { PaletteFixture } from './palette-fixture.js';
import { ScrollAreaFixture } from './scroll-area-fixture.js';
import { StretchResizeFixture } from './stretch-resize-fixture.js';
import { UnstyledControlFixture } from './unstyled-control-fixture.js';
import { V2ReferenceFixture } from './v2-reference-fixture.js';

function cancelResetRef(form: HTMLFormElement | null) {
  if (!form) return;
  const cancel = (event: Event) => event.preventDefault();
  form.addEventListener('reset', cancel);
  return () => form.removeEventListener('reset', cancel);
}

function SwitchStates() {
  const [changes, setChanges] = useState<string[]>([]);
  return (
    <section aria-label="Switch input">
      <Button>Before switches</Button>
      {['Enabled', 'Disabled', 'Read only'].map((state) => (
        <label key={state}>
          <Switch.Root
            disabled={state === 'Disabled'}
            readOnly={state === 'Read only'}
            onCheckedChange={(checked) =>
              setChanges((previous) => [...previous, `${state}:${checked}`])
            }
          >
            <Switch.Thumb />
          </Switch.Root>
          <span>{state} switch</span>
        </label>
      ))}
      <output aria-label="Switch changes">{JSON.stringify(changes)}</output>
    </section>
  );
}

function RadioGroupStates() {
  const [changes, setChanges] = useState<string[]>([]);
  return (
    <section aria-label="RadioGroup input">
      <Button>Before radios</Button>
      <RadioGroup.Root
        aria-label="Plan"
        onValueChange={(value) =>
          setChanges((previous) => [...previous, String(value)])
        }
      >
        {['free', 'team', 'pro'].map((value) => (
          <RadioGroup.Item
            key={value}
            value={value}
            disabled={value === 'team'}
          >
            <RadioGroup.Indicator />
            {value}
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
      <Button>After radios</Button>
      <output aria-label="RadioGroup changes">{JSON.stringify(changes)}</output>
    </section>
  );
}

const selectThemes = [
  { value: 'system', label: 'System' },
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
];

function SelectStates() {
  const [changes, setChanges] = useState<string[]>([]);
  return (
    <section aria-label="Select input">
      <Button>Before select</Button>
      <form aria-label="Select form">
        <Select.Root
          {...({ multiple: true } as Record<string, unknown>)}
          name="theme"
          defaultValue="system"
          items={selectThemes}
          onValueChange={(value) =>
            setChanges((previous) => [...previous, String(value)])
          }
        >
          <Select.Label>Theme</Select.Label>
          <Select.Trigger>
            <Select.Value placeholder="Choose a theme" />
            <Select.Icon />
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner>
              <Select.Popup>
                <Select.List>
                  {selectThemes.map((theme) => (
                    <Select.Item
                      key={theme.value}
                      value={theme.value}
                      disabled={theme.value === 'dark'}
                    >
                      <Select.ItemText>{theme.label}</Select.ItemText>
                      <Select.ItemIndicator>✓</Select.ItemIndicator>
                    </Select.Item>
                  ))}
                </Select.List>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      </form>
      <Button>After select</Button>
      <output aria-label="Select changes">{JSON.stringify(changes)}</output>
    </section>
  );
}

const slotLabel = (position: number, length: number) =>
  `Digit ${position} of ${length}`;

function InputOTPStates() {
  const externalLabelId = useId();
  const externalHintId = useId();
  const [events, setEvents] = useState<string[]>([]);
  const formEvents = {
    onSubmit: (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setEvents((previous) => [...previous, 'submit']);
    },
  };
  return (
    <section aria-label="Input OTP">
      <Button>Before code</Button>
      <form aria-label="Verification form" {...formEvents}>
        <Field.Root>
          <Field.Label>Verification code</Field.Label>
          <InputOTP.Root
            {...({ autoSubmit: true } as Record<string, unknown>)}
            name="code"
            length={4}
            getSlotLabel={slotLabel}
            onValueComplete={(value) =>
              setEvents((previous) => [...previous, `complete:${value}`])
            }
          >
            <InputOTP.Slot />
            <InputOTP.Slot />
            <InputOTP.Separator />
            <InputOTP.Slot />
            <InputOTP.Slot />
          </InputOTP.Root>
        </Field.Root>
        <Button type="submit">Submit code</Button>
      </form>
      <Field.Root invalid>
        <Field.Label>Backup code</Field.Label>
        <InputOTP.Root
          length={2}
          defaultValue="12"
          getSlotLabel={slotLabel}
          validationType="alphanumeric"
        >
          <InputOTP.Slot />
          <InputOTP.Slot />
        </InputOTP.Root>
        <Field.Error match>
          The code is not valid. Request a new code.
        </Field.Error>
      </Field.Root>
      <Field.Root disabled>
        <Field.Label>Disabled code</Field.Label>
        <InputOTP.Root length={2} getSlotLabel={slotLabel}>
          <InputOTP.Slot />
          <InputOTP.Slot />
        </InputOTP.Root>
      </Field.Root>
      <div id={externalLabelId}>Externally labelled code</div>
      <div id={externalHintId}>Enter two digits</div>
      <InputOTP.Root
        aria-labelledby={externalLabelId}
        length={2}
        getSlotLabel={slotLabel}
      >
        <InputOTP.Slot
          {...({
            'aria-label': 'Override',
            'aria-labelledby': externalHintId,
          } as Record<string, unknown>)}
          aria-describedby={externalHintId}
        />
        <InputOTP.Slot />
      </InputOTP.Root>
      <Button>After code</Button>
      <output aria-label="Input OTP events">{JSON.stringify(events)}</output>
    </section>
  );
}

const comboboxFruits = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
  { value: 'grape', label: 'Grape' },
];

function ComboboxStates() {
  const [changes, setChanges] = useState<string[]>([]);
  const [submits, setSubmits] = useState(0);
  return (
    <section aria-label="Combobox input">
      <Button>Before combobox</Button>
      <form
        aria-label="Combobox form"
        ref={(form) => {
          if (!form) return;
          // Count implicit submissions and keep the fixture page loaded.
          const count = (event: Event) => {
            event.preventDefault();
            setSubmits((previous) => previous + 1);
          };
          form.addEventListener('submit', count);
          return () => form.removeEventListener('submit', count);
        }}
      >
        <Field.Root>
          <Field.Label>Fruit</Field.Label>
          <Combobox.Root
            name="fruit"
            items={comboboxFruits}
            onValueChange={(value: (typeof comboboxFruits)[number] | null) =>
              setChanges((previous) => [
                ...previous,
                value ? value.value : 'null',
              ])
            }
          >
            <Combobox.InputGroup>
              <Combobox.Input placeholder="Search fruit" />
              <Combobox.Clear aria-label="Clear fruit" />
              <Combobox.Trigger aria-label="Show fruit options" />
            </Combobox.InputGroup>
            <Combobox.Portal>
              <Combobox.Positioner>
                <Combobox.Popup>
                  <Combobox.Empty>No fruit found</Combobox.Empty>
                  <Combobox.List>
                    {(item: (typeof comboboxFruits)[number]) => (
                      <Combobox.Item
                        key={item.value}
                        value={item}
                        disabled={item.value === 'banana'}
                      >
                        {item.label}
                        <Combobox.ItemIndicator />
                      </Combobox.Item>
                    )}
                  </Combobox.List>
                </Combobox.Popup>
              </Combobox.Positioner>
            </Combobox.Portal>
          </Combobox.Root>
          <Field.Description>Choose one fruit.</Field.Description>
        </Field.Root>
      </form>
      <Button>After combobox</Button>
      <Combobox.Root items={comboboxFruits}>
        <Combobox.Input
          aria-label="Standalone fruit"
          placeholder="Search without a group"
        />
      </Combobox.Root>
      <output aria-label="Combobox changes">{JSON.stringify(changes)}</output>
      <output aria-label="Combobox submits">{submits}</output>
    </section>
  );
}

function SliderStates() {
  const [events, setEvents] = useState<string[]>([]);
  return (
    <section aria-label="Slider input">
      <Button>Before slider</Button>
      <Slider.Root
        min={0}
        max={1}
        step={0.1}
        largeStep={0.5}
        defaultValue={0.5}
      >
        <Slider.Label>Gain</Slider.Label>
        <Slider.Value />
        <Slider.Control>
          <Slider.Track>
            <Slider.Indicator />
            <Slider.Thumb getAriaValueText={(value) => `${value} gain`} />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
      <Slider.Root
        defaultValue={50}
        step={5}
        onValueChange={(value) =>
          setEvents((previous) => [...previous, `change:${value}`])
        }
        onValueCommitted={(value) =>
          setEvents((previous) => [...previous, `commit:${value}`])
        }
      >
        <Slider.Label>Volume</Slider.Label>
        <Slider.Value />
        <Slider.Control>
          <Slider.Track>
            <Slider.Indicator />
            <Slider.Thumb getAriaValueText={(value) => `${value} percent`} />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
      <output aria-label="Slider events">{JSON.stringify(events)}</output>
    </section>
  );
}

const badgeLongText =
  'Awaiting approval from the regional administration team before publication';

function ResizableStates() {
  const [layouts, setLayouts] = useState<Record<string, number>[]>([]);
  return (
    <section aria-label="Resizable states">
      <Button>Before resizable</Button>
      <Resizable.Group
        data-case="horizontal"
        className="fixture-resizable"
        onLayoutChange={(layout) =>
          setLayouts((previous) => [...previous, layout])
        }
      >
        <Resizable.Panel
          panelId="nav"
          defaultSize={30}
          minSize={20}
          maxSize={50}
        >
          Navigation
        </Resizable.Panel>
        <Resizable.Handle aria-label="Resize navigation" />
        <Resizable.Panel panelId="main" defaultSize={70} minSize={30}>
          Main content
        </Resizable.Panel>
      </Resizable.Group>
      <Resizable.Group
        data-case="vertical"
        orientation="vertical"
        className="fixture-resizable fixture-resizable--tall"
      >
        <Resizable.Panel
          panelId="top"
          defaultSize={40}
          minSize={20}
          maxSize={60}
        >
          Top
        </Resizable.Panel>
        <Resizable.Handle aria-label="Resize top panel" />
        <Resizable.Panel panelId="bottom" defaultSize={60} minSize={20}>
          Bottom
        </Resizable.Panel>
      </Resizable.Group>
      <Resizable.Group data-case="rtl" dir="rtl" className="fixture-resizable">
        <Resizable.Panel
          panelId="rtl-nav"
          defaultSize={30}
          minSize={20}
          maxSize={50}
        >
          Navigation
        </Resizable.Panel>
        <Resizable.Handle aria-label="Resize RTL navigation" />
        <Resizable.Panel panelId="rtl-main" defaultSize={70} minSize={30}>
          Main content
        </Resizable.Panel>
      </Resizable.Group>
      <Button>After resizable</Button>
      <output aria-label="Resizable layout changes">
        {JSON.stringify(layouts)}
      </output>
    </section>
  );
}

function BadgeStates() {
  return (
    <section aria-label="Badge states">
      {componentManifest.components.Badge.variants.map((variant) => (
        <div key={variant} className="fixture-badges">
          <Badge variant={variant} data-case="short">
            Active {variant}
          </Badge>
          <Badge variant={variant} data-case="long">
            {badgeLongText} {variant}
          </Badge>
          <Badge variant={variant} data-case="icon">
            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12">
              <circle cx="6" cy="6" r="5" fill="currentColor" />
            </svg>
            Icon {variant}
          </Badge>
        </div>
      ))}
    </section>
  );
}

function SkeletonStates() {
  return (
    <section aria-label="Skeleton states">
      <p role="status">Loading profile</p>
      <div aria-busy="true" className="fixture-skeletons">
        <Skeleton shape="circle" style={{ width: 40, height: 40 }} />
        <Skeleton style={{ width: 160, height: 16 }} />
      </div>
    </section>
  );
}

function DecorativeLoadingStates() {
  const untyped = {
    tabIndex: 0,
    contentEditable: true,
    dangerouslySetInnerHTML: { __html: '<button>Hidden control</button>' },
  } as Record<string, unknown>;
  return (
    <section aria-label="Decorative loading">
      <Button>Before decorations</Button>
      <div contentEditable tabIndex={-1} suppressContentEditableWarning>
        <Skeleton {...untyped} style={{ width: 100, height: 16 }} />
        <Spinner {...untyped} isDecorative />
      </div>
      <Button>After decorations</Button>
      <Spinner label="Syncing files" />
    </section>
  );
}

function SpinnerStates() {
  return (
    <section aria-label="Spinner states">
      {componentManifest.components.Spinner.sizes.map((size) => (
        <Spinner key={size} size={size} label={`Loading ${size}`} />
      ))}
    </section>
  );
}

const itemLongText =
  'Quarterly_report_with_a_very_long_unbroken_identifier_that_must_wrap and a long sentence.';

function ItemStates() {
  const [primary, setPrimary] = useState(0);
  const [edit, setEdit] = useState(0);
  const [remove, setRemove] = useState(0);
  return (
    <section aria-label="Item states">
      <Button>Before item</Button>
      <Item.Group aria-label="Item examples">
        <Item.Root data-case="link">
          <Item.Icon>
            <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16">
              <path d="M3 1h7l3 3v11H3z" fill="currentColor" />
            </svg>
          </Item.Icon>
          <Item.Body>
            <Item.Link href="#report" onClick={(e) => e.preventDefault()}>
              {itemLongText}
            </Item.Link>
            <Item.Description>{itemLongText}</Item.Description>
          </Item.Body>
          <Item.Meta>{itemLongText}</Item.Meta>
          <Item.Actions>
            <Button
              isIconOnly
              isSquare
              aria-label="Edit report"
              onClick={() => setEdit((n) => n + 1)}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                width="16"
                height="16"
              >
                <path
                  d="M3 3l10 10M13 3L3 13"
                  stroke="currentColor"
                  strokeWidth="2"
                />
              </svg>
            </Button>
            <Button
              isIconOnly
              isSquare
              aria-label="Delete report"
              onClick={() => setRemove((n) => n + 1)}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                width="16"
                height="16"
              >
                <path
                  d="M3 3l10 10M13 3L3 13"
                  stroke="currentColor"
                  strokeWidth="2"
                />
              </svg>
            </Button>
          </Item.Actions>
        </Item.Root>
        <Item.Root data-case="button">
          <Item.Body>
            <Item.Button onClick={() => setPrimary((n) => n + 1)}>
              Open details
            </Item.Button>
            <Item.Description>Opens a details panel</Item.Description>
          </Item.Body>
          <Item.Meta>Draft</Item.Meta>
        </Item.Root>
        <Item.Root data-case="static">
          <Item.Body>
            <Item.Title>Static row</Item.Title>
            <Item.Description>No operation</Item.Description>
          </Item.Body>
          <Item.Meta>Read only</Item.Meta>
        </Item.Root>
      </Item.Group>
      <Button>After item</Button>
      <p data-testid="item-counts">
        primary {primary} edit {edit} delete {remove}
      </p>
    </section>
  );
}

const cardLongText =
  'Supercalifragilisticexpialidocious_unbroken_identifier_that_must_wrap and a long sentence describing the account in detail.';

function CardStates() {
  return (
    <section aria-label="Card states">
      <Card.Root data-case="full">
        <Card.Header>
          <Card.Title level="2">Profile</Card.Title>
          <Card.Description>Edit your public information</Card.Description>
        </Card.Header>
        <Card.Content>Body content</Card.Content>
        <Card.Footer>
          <Button>Save</Button>
        </Card.Footer>
      </Card.Root>
      <Card.Root data-case="content">
        <Card.Content>Content only</Card.Content>
      </Card.Root>
      <Card.Root data-case="header-footer">
        <Card.Header>
          <Card.Title level="3">Header only</Card.Title>
        </Card.Header>
        <Card.Footer>Footer text</Card.Footer>
      </Card.Root>
      <Card.Root data-case="long">
        <Card.Header>
          <Card.Title level="3">{cardLongText}</Card.Title>
          <Card.Description>{cardLongText}</Card.Description>
        </Card.Header>
        <Card.Content>{cardLongText}</Card.Content>
      </Card.Root>
    </section>
  );
}

const alertLongText =
  'Unbroken_identifier_that_must_wrap_inside_the_alert and a long sentence describing what happened.';

function AlertStates() {
  return (
    <section aria-label="Alert states">
      {componentManifest.components.Alert.variants.flatMap((variant) => [
        <Alert.Root key={`${variant}-icon`} variant={variant} data-case="icon">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
            <circle cx="8" cy="8" r="7" fill="currentColor" />
          </svg>
          <Alert.Title>Status {variant}</Alert.Title>
          <Alert.Description>Description for {variant}</Alert.Description>
        </Alert.Root>,
        <Alert.Root key={`${variant}-long`} variant={variant} data-case="long">
          <Alert.Title>{alertLongText}</Alert.Title>
          <Alert.Description>{alertLongText}</Alert.Description>
        </Alert.Root>,
      ])}
    </section>
  );
}

// A wide image proves the avatar crops instead of stretching it.
const avatarImage =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100"><rect width="200" height="100" fill="#3366cc"/><circle cx="100" cy="50" r="40" fill="#ffffff"/></svg>',
  );

function AvatarStates() {
  return (
    <section aria-label="Avatar states">
      {componentManifest.components.Avatar.sizes.map((size) => (
        <Avatar.Root key={`${size}-image`} size={size} data-case="image">
          <Avatar.Image src={avatarImage} alt={`Image ${size}`} />
          <Avatar.Fallback>IM</Avatar.Fallback>
        </Avatar.Root>
      ))}
      {componentManifest.components.Avatar.sizes.map((size) => (
        <Avatar.Root key={`${size}-fallback`} size={size} data-case="fallback">
          <Avatar.Fallback>{size.toUpperCase()}</Avatar.Fallback>
        </Avatar.Root>
      ))}
    </section>
  );
}

function ProgressStates() {
  return (
    <section aria-label="Progress states">
      {[0, 50, 100, null].map((value) => (
        <Progress.Root
          key={String(value)}
          value={value}
          label={value === null ? 'Working' : `Upload ${value}`}
        >
          <Progress.Value />
          <Progress.Track>
            <Progress.Indicator />
          </Progress.Track>
        </Progress.Root>
      ))}
    </section>
  );
}

const tableColumns = [
  'Name',
  'Email address',
  'Department',
  'Location',
  'Status',
];

function TableStates() {
  return (
    <section aria-label="Table states">
      <Button>Before table</Button>
      <Table.Container aria-label="Team members">
        <Table.Root>
          <Table.Caption>Team members</Table.Caption>
          <Table.Header>
            <Table.Row>
              {tableColumns.map((column) => (
                <Table.Head key={column} scope="col">
                  {column}
                </Table.Head>
              ))}
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {['Aya', 'Ken'].map((name) => (
              <Table.Row key={name}>
                <Table.Head scope="row">{name}</Table.Head>
                {tableColumns.slice(1).map((column) => (
                  <Table.Cell key={column}>
                    {column} of {name} in the regional office
                  </Table.Cell>
                ))}
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </Table.Container>
      <Button>After table</Button>
    </section>
  );
}

const chartSeries = componentManifest.components.Chart.series;

function ChartStates() {
  return (
    <section aria-label="Chart states">
      <Button>Before chart</Button>
      <Chart.Root data-case="visits">
        <Chart.Caption>Monthly visits</Chart.Caption>
        <Chart.Description>
          Visits rose from 120 in April to 180 in May.
        </Chart.Description>
        <Chart.Plot aria-label="Line chart of monthly visits by channel">
          <svg viewBox="0 0 120 50" aria-hidden="true">
            {chartSeries.map((series, index) => (
              <g key={series}>
                <polyline
                  points={`0,${45 - index * 6} 120,${35 - index * 6}`}
                  fill="none"
                  stroke={`var(--ui-chart-series-${series})`}
                  strokeDasharray={`var(--ui-chart-dash-${series})`}
                  strokeWidth="1.5"
                />
                <circle
                  cx={60}
                  cy={36 - index * 6}
                  r={3}
                  fill={`var(--ui-chart-series-${series})`}
                />
              </g>
            ))}
          </svg>
        </Chart.Plot>
        <Chart.Legend>
          {chartSeries.map((series) => (
            <Chart.LegendItem key={series} series={series}>
              Channel {series} with a long series name that must wrap
            </Chart.LegendItem>
          ))}
        </Chart.Legend>
        <Chart.Data summary="Show data table">
          <Table.Container aria-label="Monthly visits by channel">
            <Table.Root>
              <Table.Caption>Monthly visits by channel</Table.Caption>
              <Table.Header>
                <Table.Row>
                  <Table.Head scope="col">Month</Table.Head>
                  <Table.Head scope="col">Channel 1</Table.Head>
                  <Table.Head scope="col">Channel 2</Table.Head>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                <Table.Row>
                  <Table.Head scope="row">April</Table.Head>
                  <Table.Cell>120</Table.Cell>
                  <Table.Cell>80</Table.Cell>
                </Table.Row>
                <Table.Row>
                  <Table.Head scope="row">May</Table.Head>
                  <Table.Cell>180</Table.Cell>
                  <Table.Cell>95</Table.Cell>
                </Table.Row>
              </Table.Body>
            </Table.Root>
          </Table.Container>
        </Chart.Data>
      </Chart.Root>
      <Button>After chart</Button>
    </section>
  );
}

function BreadcrumbStates() {
  return (
    <section aria-label="Breadcrumb states">
      <Button>Before breadcrumb</Button>
      <Breadcrumb.Root>
        <Breadcrumb.List>
          <Breadcrumb.Item>
            <Breadcrumb.Link href="#home">Home</Breadcrumb.Link>
          </Breadcrumb.Item>
          <Breadcrumb.Separator />
          <Breadcrumb.Item>
            <Breadcrumb.Ellipsis />
          </Breadcrumb.Item>
          <Breadcrumb.Separator />
          <Breadcrumb.Item>
            <Breadcrumb.Link href="#catalog">
              Catalog_of_regional_products_and_services
            </Breadcrumb.Link>
          </Breadcrumb.Item>
          <Breadcrumb.Separator />
          <Breadcrumb.Item>
            <Breadcrumb.Page>
              Current_page_with_a_very_long_unbroken_title_for_wrapping
            </Breadcrumb.Page>
          </Breadcrumb.Item>
        </Breadcrumb.List>
      </Breadcrumb.Root>
      <Button>After breadcrumb</Button>
    </section>
  );
}

function PaginationStates() {
  const [clicks, setClicks] = useState(0);
  return (
    <section aria-label="Pagination states">
      <Button>Before pagination</Button>
      <Pagination.Root aria-label="Result pages">
        <Pagination.List>
          <Pagination.Item>
            <Pagination.Previous
              disabled
              onClick={() => setClicks((n) => n + 1)}
            >
              Previous
            </Pagination.Previous>
          </Pagination.Item>
          <Pagination.Item>
            <Pagination.Link href="#page-1" isCurrent>
              1
            </Pagination.Link>
          </Pagination.Item>
          <Pagination.Item>
            <Pagination.Link href="#page-2">2</Pagination.Link>
          </Pagination.Item>
          <Pagination.Item>
            <Pagination.Ellipsis label="More pages" />
          </Pagination.Item>
          <Pagination.Item>
            <Pagination.Link href="#page-9">9</Pagination.Link>
          </Pagination.Item>
          <Pagination.Item>
            <Pagination.Next href="#page-next">Next</Pagination.Next>
          </Pagination.Item>
        </Pagination.List>
      </Pagination.Root>
      <Button>After pagination</Button>
      <output aria-label="Pagination clicks">{clicks}</output>
    </section>
  );
}

function CollapsibleStates() {
  return (
    <section aria-label="Collapsible states">
      <Button>Before collapsible</Button>
      <Collapsible.Root>
        <Collapsible.Trigger>Advanced settings</Collapsible.Trigger>
        <Collapsible.Panel>
          <p>Additional settings</p>
          <Button>Panel action</Button>
        </Collapsible.Panel>
      </Collapsible.Root>
      <Collapsible.Root>
        <Collapsible.Trigger>Kept mounted</Collapsible.Trigger>
        <Collapsible.Panel keepMounted>
          <Button>Hidden action</Button>
        </Collapsible.Panel>
      </Collapsible.Root>
      <Button>After collapsible</Button>
    </section>
  );
}

function AccordionStates() {
  return (
    <section aria-label="Accordion states">
      <Button>Before accordion</Button>
      <Accordion.Root>
        {[
          { value: 'account', title: 'Account', link: 'Account link' },
          { value: 'billing', title: 'Billing', link: 'Billing link' },
          { value: 'archive', title: 'Archive', link: 'Archive link' },
        ].map((item) => (
          <Accordion.Item
            key={item.value}
            value={item.value}
            disabled={item.value === 'archive'}
          >
            <Accordion.Header level={3}>
              <Accordion.Trigger>{item.title}</Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Panel>
              <a href={`#${item.value}`}>{item.link}</a>
            </Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion.Root>
      <Button>After accordion</Button>
    </section>
  );
}

function TabsStates() {
  return (
    <section aria-label="Tabs states">
      <Button>Before tabs</Button>
      <Tabs.Root defaultValue="profile">
        <Tabs.List aria-label="Account sections">
          <Tabs.Tab value="profile">Profile</Tabs.Tab>
          <Tabs.Tab value="billing">Billing</Tabs.Tab>
          <Tabs.Tab value="team" disabled>
            Team
          </Tabs.Tab>
          <Tabs.Tab value="security">Security</Tabs.Tab>
        </Tabs.List>
        {['profile', 'billing', 'team', 'security'].map((value) => (
          <Tabs.Panel key={value} value={value}>
            <Button>{value} action</Button>
          </Tabs.Panel>
        ))}
      </Tabs.Root>
      <Button>After tabs</Button>
      <div className="fixture-tabs-wrap" data-case="wrap">
        <Tabs.Root defaultValue="overview">
          <Tabs.List aria-label="Wrapping sections">
            {['overview', 'activity', 'reports', 'settings', 'billing'].map(
              (value) => (
                <Tabs.Tab key={value} value={value}>
                  {value}
                </Tabs.Tab>
              ),
            )}
            <Tabs.Indicator />
          </Tabs.List>
          {['overview', 'activity', 'reports', 'settings', 'billing'].map(
            (value) => (
              <Tabs.Panel key={value} value={value}>
                {value} panel
              </Tabs.Panel>
            ),
          )}
        </Tabs.Root>
      </div>
      <div className="fixture-tabs-vertical" data-case="vertical">
        <Tabs.Root defaultValue="one" orientation="vertical">
          <Tabs.List aria-label="Vertical sections">
            {['one', 'two', 'three'].map((value) => (
              <Tabs.Tab key={value} value={value}>
                {value}
              </Tabs.Tab>
            ))}
            <Tabs.Indicator />
          </Tabs.List>
          {['one', 'two', 'three'].map((value) => (
            <Tabs.Panel key={value} value={value}>
              {value} panel
            </Tabs.Panel>
          ))}
        </Tabs.Root>
      </div>
    </section>
  );
}

function ToggleStates() {
  const [changes, setChanges] = useState<string[]>([]);
  const { sizes, variants } = componentManifest.components.Toggle;
  return (
    <section aria-label="Toggle states">
      <Button>Before toggle</Button>
      <Toggle
        onPressedChange={(pressed) =>
          setChanges((previous) => [...previous, `Italic:${pressed}`])
        }
      >
        Italic
      </Toggle>
      <Toggle disabled>Underline</Toggle>
      <Button>After toggle</Button>
      <output aria-label="Toggle changes">{JSON.stringify(changes)}</output>
      <div className="fixture-toggles">
        {sizes.flatMap((size) =>
          variants.flatMap((variant) =>
            [false, true].map((pressed) => (
              <Toggle
                key={`${size}-${variant}-${pressed}`}
                size={size}
                variant={variant}
                defaultPressed={pressed}
                data-case="visual"
              >
                {`Bold ${size} ${variant} ${pressed ? 'on' : 'off'}`}
              </Toggle>
            )),
          ),
        )}
      </div>
    </section>
  );
}

const tooltipLong =
  'Saves the draft to the shared workspace so that every collaborator can review the latest changes';

function TooltipStates() {
  return (
    <section aria-label="Tooltip states">
      <Button>Before tooltip</Button>
      <Tooltip.Provider delay={100}>
        <Tooltip.Root>
          <Tooltip.Trigger render={<Button />}>Save</Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Positioner sideOffset={6}>
              <Tooltip.Popup>{tooltipLong}</Tooltip.Popup>
            </Tooltip.Positioner>
          </Tooltip.Portal>
        </Tooltip.Root>
        {/* Simulate a caller without TypeScript. */}
        <Tooltip.Root
          {...({ disableHoverablePopup: true } as Record<string, unknown>)}
        >
          <Tooltip.Trigger render={<Button />}>
            Hoverable through spread
          </Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Positioner sideOffset={6}>
              <Tooltip.Popup>Stays open when the pointer enters</Tooltip.Popup>
            </Tooltip.Positioner>
          </Tooltip.Portal>
        </Tooltip.Root>
      </Tooltip.Provider>
      <Button>After tooltip</Button>
    </section>
  );
}

function HoverCardStates() {
  return (
    <section aria-label="HoverCard states">
      <Button>Before hover card</Button>
      <HoverCard.Root>
        <HoverCard.Trigger href="#profile" delay={100} closeDelay={300}>
          Profile
        </HoverCard.Trigger>
        <HoverCard.Portal>
          <HoverCard.Positioner sideOffset={8}>
            <HoverCard.Popup>
              Utakata-UI maintainers write accessible components. This card only
              repeats what the linked profile page already shows.
            </HoverCard.Popup>
            <HoverCard.Arrow />
          </HoverCard.Positioner>
        </HoverCard.Portal>
      </HoverCard.Root>
      <HoverCard.Root>
        <HoverCard.Trigger href="#second" delay={100}>
          Second link
        </HoverCard.Trigger>
        <HoverCard.Portal>
          <HoverCard.Positioner sideOffset={8}>
            <HoverCard.Popup>A second supplementary preview.</HoverCard.Popup>
          </HoverCard.Positioner>
        </HoverCard.Portal>
      </HoverCard.Root>
      <Button>After hover card</Button>
    </section>
  );
}

function PopoverStates() {
  return (
    <section aria-label="Popover states">
      <Button>Before popover</Button>
      <Popover.Root>
        <Popover.Trigger render={<Button variant="outline" />}>
          Open options
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner sideOffset={8}>
            <Popover.Popup>
              <Popover.Title>Options</Popover.Title>
              <Popover.Description>Adjust the options.</Popover.Description>
              <label>
                Name <input type="text" defaultValue="Aya" />
              </label>
              <Popover.Close render={<Button variant="outline" />}>
                Close options
              </Popover.Close>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      <Button>After popover</Button>
    </section>
  );
}

function ContextMenuStates() {
  const [actions, setActions] = useState<string[]>([]);
  const record = (name: string) => () =>
    setActions((previous) => [...previous, name]);
  return (
    <section aria-label="Context menu states">
      <Button>Before context menu</Button>
      <ContextMenu.Root>
        <ContextMenu.Trigger>
          <Button variant="outline">File area</Button>
        </ContextMenu.Trigger>
        <ContextMenu.Portal>
          <ContextMenu.Positioner>
            <ContextMenu.Popup aria-label="File actions">
              <ContextMenu.Group>
                <ContextMenu.GroupLabel>Document</ContextMenu.GroupLabel>
                <ContextMenu.Item onClick={record('Edit')}>
                  Edit
                </ContextMenu.Item>
                <ContextMenu.Item onClick={record('Duplicate')}>
                  Duplicate
                </ContextMenu.Item>
              </ContextMenu.Group>
              <ContextMenu.Separator />
              <ContextMenu.Item disabled onClick={record('Delete')}>
                Delete
              </ContextMenu.Item>
              <ContextMenu.Item onClick={record('Share')}>
                Share
              </ContextMenu.Item>
            </ContextMenu.Popup>
          </ContextMenu.Positioner>
        </ContextMenu.Portal>
      </ContextMenu.Root>
      <Button>After context menu</Button>
      <output aria-label="Context menu actions">
        {JSON.stringify(actions)}
      </output>
    </section>
  );
}

function MenuStates() {
  const [actions, setActions] = useState<string[]>([]);
  const record = (name: string) => () =>
    setActions((previous) => [...previous, name]);
  return (
    <section aria-label="Menu states">
      <Button>Before menu</Button>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger render={<Button variant="outline" />}>
          Actions
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Positioner sideOffset={4}>
            <DropdownMenu.Popup>
              <DropdownMenu.Group>
                <DropdownMenu.GroupLabel>Document</DropdownMenu.GroupLabel>
                <DropdownMenu.Item onClick={record('Edit')}>
                  Edit
                </DropdownMenu.Item>
                <DropdownMenu.Item onClick={record('Duplicate')}>
                  Duplicate
                </DropdownMenu.Item>
              </DropdownMenu.Group>
              <DropdownMenu.Separator />
              <DropdownMenu.Item disabled onClick={record('Delete')}>
                Delete
              </DropdownMenu.Item>
              <DropdownMenu.Item onClick={record('Share')}>
                Share
              </DropdownMenu.Item>
            </DropdownMenu.Popup>
          </DropdownMenu.Positioner>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      <Button>After menu</Button>
      <output aria-label="Menu actions">{JSON.stringify(actions)}</output>
    </section>
  );
}

function MenubarFixture({ rtl = false }: { rtl?: boolean }) {
  const [actions, setActions] = useState<string[]>([]);
  const record = (name: string) => () =>
    setActions((previous) => [...previous, name]);
  const label = rtl ? 'Menubar rtl states' : 'Menubar states';
  return (
    <section aria-label={label} dir={rtl ? 'rtl' : 'ltr'}>
      <DirectionProvider direction={rtl ? 'rtl' : 'ltr'}>
        <Button>Before menubar</Button>
        <Menubar.Root aria-label="Application">
          <Menubar.Menu>
            <Menubar.Trigger>File</Menubar.Trigger>
            <Menubar.Portal>
              <Menubar.Positioner sideOffset={4}>
                <Menubar.Popup>
                  <Menubar.Group>
                    <Menubar.GroupLabel>Document</Menubar.GroupLabel>
                    <Menubar.Item onClick={record('New')}>New</Menubar.Item>
                  </Menubar.Group>
                  <Menubar.Separator />
                  <Menubar.Item disabled onClick={record('Print')}>
                    Print
                  </Menubar.Item>
                  <Menubar.SubmenuRoot>
                    <Menubar.SubmenuTrigger>Export</Menubar.SubmenuTrigger>
                    <Menubar.Portal>
                      <Menubar.Positioner>
                        <Menubar.Popup>
                          <Menubar.Item onClick={record('Email')}>
                            Email
                          </Menubar.Item>
                          <Menubar.Item onClick={record('Link')}>
                            Link
                          </Menubar.Item>
                        </Menubar.Popup>
                      </Menubar.Positioner>
                    </Menubar.Portal>
                  </Menubar.SubmenuRoot>
                </Menubar.Popup>
              </Menubar.Positioner>
            </Menubar.Portal>
          </Menubar.Menu>
          <MenubarMenu label="Format">
            <Menubar.Item onClick={record('Undo')}>Undo</Menubar.Item>
            <Menubar.Item onClick={record('Redo')}>Redo</Menubar.Item>
          </MenubarMenu>
          <MenubarMenu label="View" disabled>
            <Menubar.Item>Zoom</Menubar.Item>
          </MenubarMenu>
          <MenubarMenu label="Help">
            <Menubar.Item onClick={record('About')}>About</Menubar.Item>
          </MenubarMenu>
        </Menubar.Root>
        <Button>After menubar</Button>
        <output aria-label="Menubar actions">{JSON.stringify(actions)}</output>
      </DirectionProvider>
    </section>
  );
}

function MenubarStates() {
  return (
    <>
      <MenubarFixture />
      <MenubarFixture rtl />
      <section aria-label="Menubar vertical states">
        <Menubar.Root aria-label="Sidebar" orientation="vertical">
          <MenubarMenu label="Project" side="inline-end">
            <Menubar.Item>Open</Menubar.Item>
          </MenubarMenu>
          <MenubarMenu label="Account" side="inline-end">
            <Menubar.Item>Sign out</Menubar.Item>
          </MenubarMenu>
        </Menubar.Root>
      </section>
    </>
  );
}

function NavigationMenuFixture({ rtl = false }: { rtl?: boolean }) {
  const [followed, setFollowed] = useState<string[]>([]);
  const follow = (name: string) => () =>
    setFollowed((previous) => [...previous, name]);
  const suffix = rtl ? ' rtl' : '';
  const panel = (label: string, links: [string, string][]) => (
    <NavigationMenu.Content>
      <ul aria-label={label} className="fixture-nav-links">
        {links.map(([name, href]) => (
          <li key={name}>
            <NavigationMenu.Link href={href} onClick={follow(name)}>
              {name}
            </NavigationMenu.Link>
          </li>
        ))}
      </ul>
    </NavigationMenu.Content>
  );
  return (
    <section
      aria-label={`Navigation menu states${suffix}`}
      dir={rtl ? 'rtl' : 'ltr'}
    >
      <Button>Before navigation</Button>
      <NavigationMenu.Root aria-label={`Primary${suffix}`}>
        <NavigationMenu.List>
          <NavigationMenu.Item>
            <NavigationMenu.Link
              href="#nav-home"
              active
              onClick={follow('Home')}
            >
              Home
            </NavigationMenu.Link>
          </NavigationMenu.Item>
          <NavigationMenu.Item value="products">
            <NavigationMenu.Trigger>
              Products
              <NavigationMenu.Icon />
            </NavigationMenu.Trigger>
            {panel('Products', [
              ['UI kit', '#nav-ui'],
              ['Icons', '#nav-icons'],
            ])}
          </NavigationMenu.Item>
          <NavigationMenu.Item value="company">
            <NavigationMenu.Trigger>
              Company
              <NavigationMenu.Icon />
            </NavigationMenu.Trigger>
            {panel('Company', [
              ['About', '#nav-about'],
              ['Careers', '#nav-careers'],
            ])}
          </NavigationMenu.Item>
          <NavigationMenu.Item>
            <NavigationMenu.Trigger disabled>
              Legacy
              <NavigationMenu.Icon />
            </NavigationMenu.Trigger>
          </NavigationMenu.Item>
          <NavigationMenu.Item>
            <NavigationMenu.Link
              href="#nav-pricing"
              onClick={follow('Pricing')}
            >
              Pricing
            </NavigationMenu.Link>
          </NavigationMenu.Item>
        </NavigationMenu.List>
        <NavigationMenu.Portal>
          <NavigationMenu.Positioner sideOffset={4}>
            <NavigationMenu.Popup>
              <NavigationMenu.Viewport />
            </NavigationMenu.Popup>
          </NavigationMenu.Positioner>
        </NavigationMenu.Portal>
      </NavigationMenu.Root>
      <Button>After navigation</Button>
      <output aria-label="Navigation followed">
        {JSON.stringify(followed)}
      </output>
    </section>
  );
}

function NavigationMenuStates() {
  return (
    <>
      <NavigationMenuFixture />
      <NavigationMenuFixture rtl />
      <section aria-label="Navigation menu vertical states">
        <NavigationMenu.Root aria-label="Sidebar" orientation="vertical">
          <NavigationMenu.List>
            <NavigationMenu.Item value="docs">
              <NavigationMenu.Trigger>
                Docs
                <NavigationMenu.Icon />
              </NavigationMenu.Trigger>
              <NavigationMenu.Content>
                <ul aria-label="Docs">
                  <li>
                    <NavigationMenu.Link href="#nav-guide">
                      Guide
                    </NavigationMenu.Link>
                  </li>
                </ul>
              </NavigationMenu.Content>
            </NavigationMenu.Item>
          </NavigationMenu.List>
          <NavigationMenu.Portal>
            <NavigationMenu.Positioner sideOffset={4} side="inline-end">
              <NavigationMenu.Popup>
                <NavigationMenu.Viewport />
              </NavigationMenu.Popup>
            </NavigationMenu.Positioner>
          </NavigationMenu.Portal>
        </NavigationMenu.Root>
      </section>
    </>
  );
}

const commandGroups = [
  {
    value: 'Pages',
    items: [
      { value: 'home', label: 'Home' },
      { value: 'settings', label: 'Settings' },
    ],
  },
  {
    value: 'Actions',
    items: [
      { value: 'copy', label: 'Copy link' },
      { value: 'delete', label: 'Delete project' },
    ],
  },
];

function CommandItems({ run }: { run: (value: string) => void }) {
  return (
    <>
      <Command.Empty>No commands found</Command.Empty>
      <Command.List>
        {(group: (typeof commandGroups)[number]) => (
          <Command.Group key={group.value} items={group.items}>
            <Command.GroupLabel>{group.value}</Command.GroupLabel>
            <Command.Collection>
              {(item: (typeof commandGroups)[number]['items'][number]) => (
                <Command.Item
                  key={item.value}
                  value={item}
                  disabled={item.value === 'delete'}
                  onClick={() => run(item.value)}
                >
                  {item.label}
                  {item.value === 'copy' ? (
                    <Command.Shortcut aria-hidden="true">
                      Ctrl+L
                    </Command.Shortcut>
                  ) : null}
                </Command.Item>
              )}
            </Command.Collection>
          </Command.Group>
        )}
      </Command.List>
    </>
  );
}

function CommandStates() {
  // An always-visible listbox would be seen by every page-wide listbox query in
  // the other specs, so the standalone list is only rendered for #command.
  const standalone = window.location.hash === '#command';
  const [ran, setRan] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  return (
    <section aria-label="Command states">
      <Button>Before command</Button>
      {standalone ? (
        <Command.Root items={commandGroups}>
          <Command.Panel>
            <Command.Input
              aria-label="Find a command"
              placeholder="Type a command"
            />
            <CommandItems run={(value) => setRan((all) => [...all, value])} />
          </Command.Panel>
        </Command.Root>
      ) : null}
      <Button>After command</Button>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger render={<Button variant="outline" />}>
          Open palette
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Backdrop />
          <Dialog.Popup>
            <Dialog.Title>Command palette</Dialog.Title>
            <Command.Root items={commandGroups}>
              <Command.Panel>
                <Command.Input aria-label="Search commands" />
                <CommandItems
                  run={(value) => {
                    setRan((all) => [...all, `palette:${value}`]);
                    setOpen(false);
                  }}
                />
              </Command.Panel>
            </Command.Root>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      <output aria-label="Commands run">{JSON.stringify(ran)}</output>
    </section>
  );
}

function AlertDialogStates() {
  const [deletions, setDeletions] = useState(0);
  const [open, setOpen] = useState(false);
  return (
    <section aria-label="AlertDialog states">
      <Button>Before alert dialog</Button>
      <AlertDialog.Root open={open} onOpenChange={setOpen}>
        <AlertDialog.Trigger render={<Button variant="outline" />}>
          Delete file
        </AlertDialog.Trigger>
        <AlertDialog.Portal>
          <AlertDialog.Backdrop />
          <AlertDialog.Popup>
            <AlertDialog.Title>Delete file?</AlertDialog.Title>
            <AlertDialog.Description>
              This cannot be undone.
            </AlertDialog.Description>
            <AlertDialog.Close render={<Button variant="outline" />}>
              Cancel
            </AlertDialog.Close>
            <Button
              onClick={() => {
                setDeletions((count) => count + 1);
                setOpen(false);
              }}
            >
              Delete permanently
            </Button>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
      <Button>After alert dialog</Button>
      <output aria-label="Deletions">{deletions}</output>
    </section>
  );
}

function ActionButtonPresses() {
  const [presses, setPresses] = useState(0);
  return (
    <>
      <ActionButton
        label="Add to cart"
        onClick={() => setPresses((count) => count + 1)}
      />
      <output aria-label="Action presses">{presses}</output>
    </>
  );
}

function TitledDialogStates() {
  return (
    <section aria-label="TitledDialog states">
      <Button>Before titled dialog</Button>
      <TitledDialog
        trigger={<Button variant="outline">Edit profile</Button>}
        title="Edit profile"
        description="Changes are visible to your team."
        closeLabel="Cancel editing"
        actions={<Button>Save profile</Button>}
      >
        <Field.Root>
          <Field.Label>Display name</Field.Label>
          <Field.Control defaultValue="utakata" />
        </Field.Root>
      </TitledDialog>
      <Button>After titled dialog</Button>
    </section>
  );
}

function ConfirmDialogStates() {
  const [attempts, setAttempts] = useState(0);
  const [removed, setRemoved] = useState(0);
  return (
    <section aria-label="ConfirmDialog states">
      <Button>Before confirm dialog</Button>
      <ConfirmDialog
        trigger={<Button variant="outline">Remove member</Button>}
        title="Remove Avery from the team?"
        description="Avery loses access to every team project."
        cancelLabel="Keep member"
        confirmLabel="Remove"
        pendingLabel="Removing…"
        confirmErrorMessage="Avery could not be removed. Try again."
        variant="destructive"
        onConfirm={() => {
          // The first attempt fails so the failure and retry path is covered.
          const attempt = attempts + 1;
          setAttempts(attempt);
          return new Promise<void>((resolve, reject) =>
            setTimeout(() => {
              if (attempt === 1) reject(new Error('offline'));
              else {
                setRemoved((count) => count + 1);
                resolve();
              }
            }, 150),
          );
        }}
      />
      <Button>After confirm dialog</Button>
      <output aria-label="Confirm attempts">{attempts}</output>
      <output aria-label="Removals">{removed}</output>
    </section>
  );
}

const sheetOptions = Array.from({ length: 60 }, (_, index) => index + 1);

function DrawerStates() {
  const [applied, setApplied] = useState(0);
  return (
    <section aria-label="Drawer states">
      <Button>Before drawer</Button>
      {componentManifest.components.Drawer.sides.map((side) => (
        <Drawer.Root key={side} side={side}>
          <Drawer.Trigger render={<Button variant="outline" />}>
            Open {side} drawer
          </Drawer.Trigger>
          <Drawer.Portal>
            <Drawer.Backdrop />
            <Drawer.Popup>
              <Drawer.Title>Filters on the {side}</Drawer.Title>
              <Drawer.Description>
                Narrow the list of results.
              </Drawer.Description>
              <Drawer.Close render={<Button variant="outline" />}>
                Close {side} drawer
              </Drawer.Close>
              {sheetOptions.map((option) => (
                <p key={option}>
                  Filter option {option} / 絞り込み条件 {option}
                </p>
              ))}
              <Button onClick={() => setApplied((count) => count + 1)}>
                Apply {side} filters
              </Button>
            </Drawer.Popup>
          </Drawer.Portal>
        </Drawer.Root>
      ))}
      <Button>After drawer</Button>
      <output aria-label="Applied filters">{applied}</output>
    </section>
  );
}

function SheetStates() {
  return (
    <section aria-label="Sheet states">
      <Button>Before sheet</Button>
      {componentManifest.components.Sheet.sides.map((side) => (
        <Sheet.Root key={side}>
          <Sheet.Trigger render={<Button variant="outline" />}>
            Open {side} sheet
          </Sheet.Trigger>
          <Sheet.Portal>
            <Sheet.Backdrop />
            <Sheet.Popup side={side}>
              <Sheet.Title>Filters on the {side}</Sheet.Title>
              <Sheet.Description>Narrow the list of results.</Sheet.Description>
              <Sheet.Close render={<Button variant="outline" />}>
                Close {side} sheet
              </Sheet.Close>
              {sheetOptions.map((option) => (
                <p key={option}>
                  Filter option {option} / 絞り込み条件 {option}
                </p>
              ))}
              <Button>Apply {side} filters</Button>
            </Sheet.Popup>
          </Sheet.Portal>
        </Sheet.Root>
      ))}
      <Button>After sheet</Button>
    </section>
  );
}

function SidebarStates() {
  return (
    <section aria-label="Sidebar states">
      <Button>Before sidebar</Button>
      <Sidebar.Provider>
        <Sidebar.Root aria-label="Fixture navigation" closeLabel="Close menu">
          <Sidebar.Header>Utakata fixture</Sidebar.Header>
          <Sidebar.Content>
            <Sidebar.Group>
              <Sidebar.GroupLabel>Project</Sidebar.GroupLabel>
              <Sidebar.Menu>
                <Sidebar.MenuItem>
                  <Sidebar.MenuButton href="#sidebar-overview" isCurrent>
                    Overview
                  </Sidebar.MenuButton>
                </Sidebar.MenuItem>
                <Sidebar.MenuItem>
                  <Sidebar.MenuButton href="#sidebar-settings">
                    Settings
                  </Sidebar.MenuButton>
                </Sidebar.MenuItem>
                <Sidebar.MenuItem>
                  <Sidebar.MenuButton href="#sidebar-long">
                    Internationalization_and_localization_configuration_overview
                  </Sidebar.MenuButton>
                </Sidebar.MenuItem>
                <Sidebar.MenuItem>
                  <Sidebar.MenuButton href="#sidebar-japanese">
                    アクセシビリティと多言語対応の設定をまとめて確認するページ
                  </Sidebar.MenuButton>
                </Sidebar.MenuItem>
              </Sidebar.Menu>
            </Sidebar.Group>
            <Sidebar.Group>
              <Sidebar.GroupLabel>Account</Sidebar.GroupLabel>
              <Sidebar.Menu>
                <Sidebar.MenuItem>
                  <Sidebar.MenuButton href="#sidebar-profile">
                    Profile
                  </Sidebar.MenuButton>
                </Sidebar.MenuItem>
              </Sidebar.Menu>
            </Sidebar.Group>
          </Sidebar.Content>
          <Sidebar.Footer>Version 1.0</Sidebar.Footer>
        </Sidebar.Root>
        <div className="fixture-sidebar-inset">
          <Sidebar.Trigger isIconOnly aria-label="Toggle navigation">
            <svg aria-hidden="true" width="16" height="16">
              <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" />
            </svg>
          </Sidebar.Trigger>
          <p>Page content next to the sidebar.</p>
        </div>
      </Sidebar.Provider>
      <Button>After sidebar</Button>
    </section>
  );
}

function ToastList() {
  const manager = useToastManager();
  return manager.toasts.map((toast) => (
    <Toast.Root key={toast.id} toast={toast}>
      <Toast.Content>
        <Toast.Title />
        <Toast.Description />
        <Toast.Action />
        <Toast.Close>Dismiss</Toast.Close>
      </Toast.Content>
    </Toast.Root>
  ));
}

function ToastControls({ onUndo }: { onUndo: () => void }) {
  const manager = useToastManager();
  const long =
    'A long description that wraps over several lines so that a stack of toasts becomes taller than a short screen.';
  return (
    <>
      <Button
        onClick={() =>
          manager.add({
            title: 'Saved',
            description: 'Your draft was saved.',
            timeout: 800,
          })
        }
      >
        Add timed toast
      </Button>
      <Button
        onClick={() =>
          manager.add({
            title: 'Item archived',
            timeout: 0,
            actionProps: { children: 'Undo', onClick: onUndo },
          })
        }
      >
        Add persistent toast
      </Button>
      <Button
        onClick={() => {
          for (let index = 1; index <= 5; index += 1)
            manager.add({
              title: `Notice ${index}`,
              description: long,
              timeout: 0,
            });
        }}
      >
        Add many toasts
      </Button>
    </>
  );
}

function ToastStates() {
  const [undos, setUndos] = useState(0);
  return (
    <section aria-label="Toast states">
      <Toast.Provider>
        <Button>Before toast</Button>
        <ToastControls onUndo={() => setUndos((count) => count + 1)} />
        <output aria-label="Undo count">{undos}</output>
        <Toast.Portal>
          <Toast.Viewport>
            <ToastList />
          </Toast.Viewport>
        </Toast.Portal>
      </Toast.Provider>
    </section>
  );
}

function DatePickerStates() {
  const [date, setDate] = useState<CalendarDate | null>('2026-11-10');
  const [submissions, setSubmissions] = useState(0);
  return (
    <section aria-label="Date Picker states">
      <form
        aria-label="Booking date form"
        ref={(form) => {
          if (!form) return;
          const count = (event: Event) => {
            event.preventDefault();
            setSubmissions((previous) => previous + 1);
          };
          form.addEventListener('submit', count);
          return () => form.removeEventListener('submit', count);
        }}
      >
        <DatePicker
          label="Booking date"
          name="bookingDate"
          locale="en-US"
          today="2026-11-10"
          minDate="2026-11-05"
          defaultValue="2026-11-10"
          value={date}
          onValueChange={setDate}
          labels={{
            openCalendar: 'Open booking calendar',
            calendarTitle: 'Choose booking date',
            formatHint: 'Use YYYY-MM-DD.',
            invalidDate: 'Enter a valid ISO date.',
            unavailableDate: 'This date is unavailable.',
          }}
          calendarLabels={{
            previousMonth: 'Previous month',
            nextMonth: 'Next month',
            selected: 'Selected',
          }}
        />
        <DatePicker label="Closed date" disabled />
        <Button type="submit">Submit booking</Button>
        <Button type="reset" variant="outline">
          Reset booking
        </Button>
        <output aria-label="Booking submissions">{submissions}</output>
      </form>
    </section>
  );
}

function CalendarStates() {
  const [value, setValue] = useState<unknown>(null);
  const [single, setSingle] = useState('');
  return (
    <section aria-label="Calendar states">
      <Button>Before calendar</Button>
      <Calendar
        aria-label="Booking dates"
        mode="range"
        locale="en-US"
        today="2026-11-10"
        defaultMonth="2026-11"
        defaultValue={{ from: '2026-11-12', to: '2026-11-14' }}
        minDate="2026-10-01"
        isDateDisabled={(date) => date === '2026-11-18'}
        onValueChange={setValue}
      />
      <Calendar
        aria-label="Appointment date"
        locale="en-US"
        today="2026-11-10"
        defaultMonth="2026-11"
        weekStartsOn={1}
        onValueChange={setSingle}
      />
      <Button>After calendar</Button>
      <output aria-label="Calendar value">{JSON.stringify(value)}</output>
      <output aria-label="Single value">{single}</output>
    </section>
  );
}

function ToggleGroupStates() {
  const [changes, setChanges] = useState<string[]>([]);
  return (
    <section aria-label="ToggleGroup states">
      <Button>Before groups</Button>
      <ToggleGroup.Root
        aria-label="Text format"
        multiple
        onValueChange={(value) =>
          setChanges((previous) => [...previous, `format:${value.join(',')}`])
        }
      >
        <ToggleGroup.Item value="bold">Bold</ToggleGroup.Item>
        <ToggleGroup.Item value="italic" disabled>
          Italic
        </ToggleGroup.Item>
        <ToggleGroup.Item value="underline">Underline</ToggleGroup.Item>
        <ToggleGroup.Item value="strike">Strike</ToggleGroup.Item>
      </ToggleGroup.Root>
      <ToggleGroup.Root
        aria-label="Alignment"
        orientation="vertical"
        defaultValue={['center']}
        onValueChange={(value) =>
          setChanges((previous) => [...previous, `align:${value.join(',')}`])
        }
      >
        <ToggleGroup.Item value="left">Left</ToggleGroup.Item>
        <ToggleGroup.Item value="center">Center</ToggleGroup.Item>
        <ToggleGroup.Item value="right" disabled>
          Right
        </ToggleGroup.Item>
        <ToggleGroup.Item value="justify">Justify</ToggleGroup.Item>
      </ToggleGroup.Root>
      <Button>After groups</Button>
      <output aria-label="Group changes">{JSON.stringify(changes)}</output>
    </section>
  );
}

function ButtonGroupStates() {
  return (
    <section aria-label="ButtonGroup states">
      <Button>Before button groups</Button>
      <ButtonGroup aria-label="History actions" data-case="horizontal">
        <Button variant="outline">Back</Button>
        <Button variant="outline" disabled>
          Forward
        </Button>
        <Button variant="outline">Copy</Button>
        <Button variant="solid">Paste</Button>
      </ButtonGroup>
      <ButtonGroup
        aria-label="Order actions"
        orientation="vertical"
        data-case="vertical"
      >
        <Button variant="outline">Top</Button>
        <Button variant="outline" disabled>
          Up
        </Button>
        <Button variant="outline">Down</Button>
      </ButtonGroup>
      <div className="fixture-button-group-wrap">
        <ButtonGroup aria-label="Many actions" data-case="wrap">
          {['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'].map(
            (name) => (
              <Button key={name} variant="outline">
                {name}
              </Button>
            ),
          )}
        </ButtonGroup>
      </div>
      <Button>After button groups</Button>
    </section>
  );
}

function InputGroupStates() {
  const [searches, setSearches] = useState(0);
  const unitId = useId();
  return (
    <section aria-label="InputGroup states">
      {/* The spec counts submit events; nothing here may submit by itself. */}
      <form>
        <Field.Root name="docs-query">
          <Field.Label>Search docs</Field.Label>
          <InputGroup.Root data-case="search">
            <InputGroup.Addon>
              <svg
                aria-hidden="true"
                width="16"
                height="16"
                viewBox="0 0 16 16"
              >
                <circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" />
              </svg>
            </InputGroup.Addon>
            <Input type="search" />
            <InputGroup.Addon align="inline-end">
              <InputGroup.Button onClick={() => setSearches((n) => n + 1)}>
                Run search
              </InputGroup.Button>
            </InputGroup.Addon>
          </InputGroup.Root>
        </Field.Root>
      </form>
      <output aria-label="Search count">{searches}</output>
      <Field.Root name="parcel-weight" invalid>
        <Field.Label>Parcel weight</Field.Label>
        <InputGroup.Root data-case="invalid">
          <Input defaultValue="heavy" aria-describedby={unitId} />
          <InputGroup.Addon align="inline-end">
            <InputGroup.Text id={unitId}>
              kilograms per parcel, entered as a decimal number
            </InputGroup.Text>
          </InputGroup.Addon>
        </InputGroup.Root>
        <Field.Error match>Enter the weight as a number.</Field.Error>
      </Field.Root>
      <Field.Root name="mirror-site" disabled>
        <Field.Label>Mirror site</Field.Label>
        <InputGroup.Root data-case="disabled">
          <InputGroup.Addon>
            <InputGroup.Text>https://</InputGroup.Text>
          </InputGroup.Addon>
          <Input defaultValue="mirror.example" />
        </InputGroup.Root>
      </Field.Root>
      <Field.Root name="license-key">
        <Field.Label>License key</Field.Label>
        <InputGroup.Root data-case="readonly">
          <InputGroup.Addon>
            <InputGroup.Text>KEY-</InputGroup.Text>
          </InputGroup.Addon>
          <Input defaultValue="0042" readOnly />
        </InputGroup.Root>
      </Field.Root>
      <Field.Root name="release-notes">
        <Field.Label>Release notes</Field.Label>
        <InputGroup.Root data-case="block">
          <InputGroup.Addon align="block-start">
            <InputGroup.Text>Markdown</InputGroup.Text>
          </InputGroup.Addon>
          <Textarea />
        </InputGroup.Root>
      </Field.Root>
    </section>
  );
}

function Fixture() {
  return (
    <main>
      <h1>Accessibility fixtures</h1>
      <section aria-label="Buttons">
        {componentManifest.components.Button.variants.flatMap((variant) =>
          componentManifest.components.Button.sizes.map((size) => (
            <Button key={`${variant}-${size}`} variant={variant} size={size}>
              {variant} {size}
            </Button>
          )),
        )}
        <Button isIconOnly aria-label="Close notification">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
            <path d="M3 3L13 13M13 3L3 13" stroke="currentColor" />
          </svg>
        </Button>
        <Button disabled>Unavailable</Button>
      </section>
      <section aria-label="IconButton states">
        {componentManifest.components.IconButton.variants.flatMap((variant) =>
          componentManifest.components.IconButton.sizes.map((size) => (
            <IconButton
              key={`${variant}-${size}`}
              variant={variant}
              size={size}
              label={`icon ${variant} ${size}`}
              icon={
                <svg
                  aria-hidden="true"
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                >
                  <path d="M3 3L13 13M13 3L3 13" stroke="currentColor" />
                </svg>
              }
            />
          )),
        )}
      </section>
      <section aria-label="LinkButton states">
        {componentManifest.components.LinkButton.variants.flatMap((variant) =>
          componentManifest.components.LinkButton.sizes.map((size) => (
            <LinkButton
              key={`${variant}-${size}`}
              href={`#link-${variant}-${size}`}
              variant={variant}
              size={size}
            >
              {`link ${variant} ${size}`}
            </LinkButton>
          )),
        )}
      </section>
      <section aria-label="ActionButton states">
        {componentManifest.components.ActionButton.variants.flatMap((variant) =>
          componentManifest.components.ActionButton.sizes.map((size) => (
            <ActionButton
              key={`${variant}-${size}`}
              variant={variant}
              size={size}
              label={`action ${variant} ${size}`}
              startIcon={
                <svg
                  aria-hidden="true"
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                >
                  <path d="M3 8H13M8 3V13" stroke="currentColor" />
                </svg>
              }
            />
          )),
        )}
        <ActionButton label="Action unavailable" disabled />
        <ActionButtonPresses />
      </section>
      <Field.Root>
        <Field.Label>Email</Field.Label>
        <Field.Control type="email" />
        <Field.Description>Enter your contact email.</Field.Description>
      </Field.Root>
      <Dialog.Root>
        <Dialog.Trigger render={<Button />}>Open settings</Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Backdrop />
          <Dialog.Popup>
            <Dialog.Title>Settings</Dialog.Title>
            <Dialog.Description>Update your preferences.</Dialog.Description>
            <Dialog.Close render={<Button />}>Close settings</Dialog.Close>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      <section aria-label="Static display">
        <p>
          Search:{' '}
          <KbdGroup aria-label="Control and K">
            <span aria-hidden="true">
              <Kbd>Ctrl</Kbd> + <Kbd size="sm">K</Kbd>
            </span>
          </KbdGroup>
        </p>
        <Separator />
        <div className="fixture-row">
          <span>Profile</span>
          <Separator isDecorative={false} orientation="vertical" />
          <span>Settings</span>
        </div>
      </section>
      <section aria-label="Input states">
        {componentManifest.components.Input.sizes.map((size) => (
          <div key={size} className="fixture-inputs">
            <Field.Root name={`input-${size}`}>
              <Field.Label>Input {size}</Field.Label>
              <Input size={size} placeholder="Enter a value" />
              <Field.Description>
                Required contact information.
              </Field.Description>
            </Field.Root>
            <Input
              size={size}
              aria-label={`Read only ${size}`}
              readOnly
              defaultValue="Kept value"
            />
            <Input
              size={size}
              aria-label={`Disabled ${size}`}
              disabled
              defaultValue="Unavailable"
            />
            <Field.Root invalid>
              <Field.Label>Invalid {size}</Field.Label>
              <Input size={size} defaultValue="Invalid value" />
              <Field.Error match>Enter a valid contact value.</Field.Error>
            </Field.Root>
          </div>
        ))}
      </section>
      <section aria-label="TextField states">
        {componentManifest.components.TextField.sizes.map((size) => (
          <div key={size} className="fixture-inputs">
            <TextField
              size={size}
              label={`Text field ${size}`}
              type="email"
              autoComplete="email"
              description="Used only for receipts."
            />
            <TextField
              size={size}
              label={`Invalid text field ${size}`}
              defaultValue="Invalid value"
              errorMessage="Enter an address such as name@example.com."
            />
            <TextField
              size={size}
              label={`Disabled text field ${size}`}
              disabled
              defaultValue="Unavailable"
            />
          </div>
        ))}
      </section>
      <section aria-label="TextareaField states">
        {componentManifest.components.TextareaField.sizes.map((size) => (
          <div key={size} className="fixture-inputs">
            <TextareaField
              size={size}
              label={`Textarea field ${size}`}
              description="Up to 500 characters."
            />
            <TextareaField
              size={size}
              label={`Invalid textarea field ${size}`}
              defaultValue="Hi"
              errorMessage="Write at least 10 characters."
            />
            <TextareaField
              size={size}
              label={`Disabled textarea field ${size}`}
              disabled
              defaultValue="Unavailable"
            />
          </div>
        ))}
      </section>
      <section aria-label="Textarea states">
        {componentManifest.components.Textarea.sizes.map((size) => (
          <form key={size} className="fixture-inputs">
            <Field.Root name="notes">
              <Field.Label>Notes {size}</Field.Label>
              <Textarea size={size} maxLength={8} />
              <Field.Description>
                Up to 8 characters, including line breaks.
              </Field.Description>
            </Field.Root>
            <Textarea
              size={size}
              aria-label={`Read only notes ${size}`}
              name="readonly"
              readOnly
              defaultValue="Kept value"
            />
            <Textarea
              size={size}
              aria-label={`Disabled notes ${size}`}
              name="disabled"
              disabled
              defaultValue="Unavailable"
            />
            <Field.Root invalid>
              <Field.Label>Invalid notes {size}</Field.Label>
              <Textarea size={size} defaultValue="Invalid note" />
              <Field.Error match>Enter a valid note.</Field.Error>
            </Field.Root>
          </form>
        ))}
      </section>
      <section aria-label="NativeSelect states">
        {componentManifest.components.NativeSelect.sizes.map((size) => (
          <form key={size} className="fixture-inputs">
            <Field.Root name="country">
              <Field.Label>Country {size}</Field.Label>
              <NativeSelect size={size} defaultValue="jp">
                <option value="jp">Japan</option>
                <option value="ca" disabled>
                  Canada
                </option>
                <optgroup label="Other countries">
                  <option value="us">United States</option>
                </optgroup>
              </NativeSelect>
              <Field.Description>Used for shipping.</Field.Description>
            </Field.Root>
            <NativeSelect
              size={size}
              disabled
              name="disabled"
              aria-label={`Disabled country ${size}`}
            >
              <option value="jp">Japan</option>
            </NativeSelect>
            <Field.Root invalid>
              <Field.Label>Invalid country {size}</Field.Label>
              <NativeSelect size={size}>
                <option value="">Choose a country</option>
              </NativeSelect>
              <Field.Error match>Choose a valid country.</Field.Error>
            </Field.Root>
            <Button type="reset">Reset country {size}</Button>
          </form>
        ))}
      </section>
      <section aria-label="Checkbox reset">
        {[false, true].flatMap((canceled) =>
          [false, true].map((defaultChecked) => {
            const name = `Reset ${canceled ? 'canceled' : 'allowed'} default ${defaultChecked}`;
            return (
              <form key={name} ref={canceled ? cancelResetRef : undefined}>
                <Checkbox.Root
                  aria-label={name}
                  name="choice"
                  value="yes"
                  defaultChecked={defaultChecked}
                >
                  <Checkbox.Indicator />
                </Checkbox.Root>
                <Button type="reset">{name}</Button>
              </form>
            );
          }),
        )}
      </section>
      <SwitchStates />
      <RadioGroupStates />
      <SelectStates />
      <InputOTPStates />
      <ComboboxStates />
      <SliderStates />
      <ResizableStates />
      <BadgeStates />
      <SkeletonStates />
      <SpinnerStates />
      <DecorativeLoadingStates />
      <CardStates />
      <EmptyFixture />
      <ItemStates />
      <AlertStates />
      <AvatarStates />
      <ProgressStates />
      <TableStates />
      <ChartStates />
      <BreadcrumbStates />
      <PaginationStates />
      <CarouselFixture />
      <CollapsibleStates />
      <AccordionStates />
      <TabsStates />
      <ToggleStates />
      <TooltipStates />
      <HoverCardStates />
      <PopoverStates />
      <MenuStates />
      <ContextMenuStates />
      <MenubarStates />
      <NavigationMenuStates />
      <AlertDialogStates />
      <ConfirmDialogStates />
      <TitledDialogStates />
      <CommandStates />
      <SheetStates />
      <SidebarStates />
      <DrawerStates />
      <ToastStates />
      <ToggleGroupStates />
      <CalendarStates />
      <DatePickerStates />
      <ButtonGroupStates />
      <InputGroupStates />
      <section aria-label="Additional public configurations">
        {componentManifest.components.Card.headingLevels.map((level) => (
          <Card.Root key={level}>
            <Card.Title level={level}>Card heading {level}</Card.Title>
          </Card.Root>
        ))}
        <Accordion.Root>
          {componentManifest.components.Accordion.headingLevels.map((level) => (
            <Accordion.Item key={level} value={String(level)}>
              <Accordion.Header level={level}>
                <Accordion.Trigger>Accordion heading {level}</Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Panel>Details</Accordion.Panel>
            </Accordion.Item>
          ))}
        </Accordion.Root>
        <RadioGroup.Root
          orientation="horizontal"
          aria-label="Horizontal options"
        >
          <RadioGroup.Item value="basic">
            <RadioGroup.Indicator />
            Basic
          </RadioGroup.Item>
          <RadioGroup.Item value="pro">
            <RadioGroup.Indicator />
            Pro
          </RadioGroup.Item>
        </RadioGroup.Root>
        <Field.Root>
          <Field.Label>Message with footer</Field.Label>
          <InputGroup.Root>
            <Textarea />
            <InputGroup.Addon align="block-end">
              <InputGroup.Text>Plain text</InputGroup.Text>
            </InputGroup.Addon>
          </InputGroup.Root>
        </Field.Root>
      </section>
      <section aria-label="Button widths">
        {componentManifest.components.Button.variants.flatMap((variant) =>
          componentManifest.components.Button.sizes.map((size) => (
            <Button
              key={`${variant}-${size}`}
              variant={variant}
              size={size}
              width="fill"
            >
              Wide {size} {variant}
            </Button>
          )),
        )}
      </section>
      <Field.Root>
        <Field.Label>Compact note</Field.Label>
        <Field.Control controlSize="sm" />
      </Field.Root>
      <Field.Root>
        <Field.Label>Spacious note</Field.Label>
        <Field.Control controlSize="lg" />
      </Field.Root>
    </main>
  );
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing fixture root');
const paletteLocale = new URLSearchParams(location.search).get('palette');
const effectRuntime = new URLSearchParams(location.search).get(
  'effect-recipes',
);
const effectSaveReaderLocale = new URLSearchParams(location.search).get(
  'effect-save-reader',
);
const EffectSaveReader = lazy(() =>
  import('./effect-save-reader-fixture.js').then(
    ({ EffectSaveReaderFixture }) => ({ default: EffectSaveReaderFixture }),
  ),
);
const EffectRecipes = lazy(() =>
  import('./effect-recipes-fixture.js').then(({ EffectRecipesFixture }) => ({
    default: EffectRecipesFixture,
  })),
);
const usageRecipe = new URLSearchParams(location.search).get('usage-recipe');
const UsageRecipe = lazy(() =>
  import('./usage-recipes-fixture.js').then(({ UsageRecipeFixture }) => ({
    default: UsageRecipeFixture,
  })),
);
createRoot(root).render(
  usageRecipe ? (
    <StrictMode>
      <Suspense>
        <UsageRecipe name={usageRecipe} />
      </Suspense>
    </StrictMode>
  ) : effectSaveReaderLocale === 'en' || effectSaveReaderLocale === 'ja' ? (
    <StrictMode>
      <Suspense>
        <EffectSaveReader locale={effectSaveReaderLocale} />
      </Suspense>
    </StrictMode>
  ) : effectRuntime ? (
    <StrictMode>
      <Suspense>
        <EffectRecipes runtime={effectRuntime} />
      </Suspense>
    </StrictMode>
  ) : new URLSearchParams(location.search).has('control-sizing') ? (
    <ControlSizingFixture />
  ) : new URLSearchParams(location.search).has('v2-reference') ? (
    <V2ReferenceFixture
      candidate={
        new URLSearchParams(location.search).get('v2-reference') === 'candidate'
      }
    />
  ) : new URLSearchParams(location.search).has('carousel') ? (
    <CarouselPage />
  ) : new URLSearchParams(location.search).has('focus-contrast') ? (
    <FocusContrastFixture
      name={new URLSearchParams(location.search).get('focus-contrast') ?? ''}
    />
  ) : new URLSearchParams(location.search).has('unstyled-control') ? (
    <UnstyledControlFixture />
  ) : new URLSearchParams(location.search).has('focus-adjacent') ? (
    <FocusAdjacentFixture />
  ) : new URLSearchParams(location.search).has('stretch-resize') ? (
    <StretchResizeFixture />
  ) : new URLSearchParams(location.search).has('field-width') ? (
    <FieldWidthFixture />
  ) : new URLSearchParams(location.search).has('scroll-area') ? (
    <ScrollAreaFixture />
  ) : new URLSearchParams(location.search).has('lism') ? (
    <LismFixture />
  ) : new URLSearchParams(location.search).has('reader') ? (
    <LayoutFixture variants={false} />
  ) : paletteLocale ? (
    <PaletteFixture locale={paletteLocale} />
  ) : new URLSearchParams(location.search).has('layout') ? (
    <LayoutFixture />
  ) : new URLSearchParams(location.search).has('interaction') ? (
    <InteractionFixture />
  ) : (
    <Fixture />
  ),
);
