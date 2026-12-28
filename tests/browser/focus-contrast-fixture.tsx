import { type ReactNode, useEffect, useRef } from 'react';
import {
  Accordion,
  Breadcrumb,
  Button,
  Calendar,
  Chart,
  Collapsible,
  Combobox,
  Command,
  Dialog,
  DropdownMenu,
  Field,
  HoverCard,
  Input,
  InputGroup,
  Item,
  Menubar,
  NavigationMenu,
  Pagination,
  Popover,
  RadioGroup,
  Select,
  Sidebar,
  Slider,
  Table,
  Tabs,
  Toast,
  Toggle,
  ToggleGroup,
  Tooltip,
  useToastManager,
} from '../../packages/react/src/index.js';
import { MenubarMenu } from '../../packages/react/src/tests/MenubarMenu.js';

// One component per page (`?focus-contrast=<case>`), so that popups and modal
// surfaces cannot affect each other while the focus indicator is measured.

const fruits = [
  { value: 'apple', label: 'Apple' },
  { value: 'cherry', label: 'Cherry' },
];

const commands = [
  {
    value: 'Actions',
    items: [
      { value: 'copy', label: 'Copy link' },
      { value: 'print', label: 'Print' },
    ],
  },
];

function CommandCase() {
  return (
    <Command.Root items={commands}>
      <Command.Panel>
        <Command.Input aria-label="Find a command" />
        <Command.List>
          {(group: (typeof commands)[number]) => (
            <Command.Group key={group.value} items={group.items}>
              <Command.GroupLabel>{group.value}</Command.GroupLabel>
              <Command.Collection>
                {(item: (typeof commands)[number]['items'][number]) => (
                  <Command.Item key={item.value} value={item}>
                    {item.label}
                  </Command.Item>
                )}
              </Command.Collection>
            </Command.Group>
          )}
        </Command.List>
      </Command.Panel>
    </Command.Root>
  );
}

function AddToasts() {
  const manager = useToastManager();
  const added = useRef(false);
  useEffect(() => {
    if (added.current) return;
    added.current = true;
    manager.add({
      title: 'Item archived',
      timeout: 0,
      actionProps: { children: 'Undo' },
    });
  }, [manager]);
  return null;
}

function ToastList() {
  const { toasts } = useToastManager();
  return toasts.map((toast) => (
    <Toast.Root key={toast.id} toast={toast}>
      <Toast.Content>
        <Toast.Title />
        <Toast.Action />
        <Toast.Close aria-label="Close notice" />
      </Toast.Content>
    </Toast.Root>
  ));
}

function Overlay({ children }: { children: ReactNode }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger>Open dialog</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Popup>
          <Dialog.Title>Settings</Dialog.Title>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const cases: Record<string, () => ReactNode> = {
  'field-control': () => (
    <Field.Root>
      <Field.Label>Name</Field.Label>
      <Field.Control />
    </Field.Root>
  ),
  dialog: () => (
    <Overlay>
      <p>
        <button type="button">Plain button</button>{' '}
        <a href="#help">Help link</a>
      </p>
    </Overlay>
  ),
  command: () => <CommandCase />,
  item: () => (
    <Item.Group aria-label="Items">
      <Item.Root>
        <Item.Body>
          <Item.Link href="#report">Quarterly report</Item.Link>
          <Item.Description>Updated today</Item.Description>
        </Item.Body>
      </Item.Root>
      <Item.Root>
        <Item.Body>
          <Item.Button>Open details</Item.Button>
          <Item.Description>Opens a details panel</Item.Description>
        </Item.Body>
      </Item.Root>
    </Item.Group>
  ),
  table: () => (
    <Table.Container aria-label="Team" style={{ maxInlineSize: '16rem' }}>
      <Table.Root>
        <Table.Caption>Team</Table.Caption>
        <Table.Body>
          <Table.Row>
            <Table.Head scope="row">Aya</Table.Head>
            <Table.Cell>Regional office in a long column</Table.Cell>
            <Table.Cell>Engineering department</Table.Cell>
          </Table.Row>
        </Table.Body>
      </Table.Root>
    </Table.Container>
  ),
  breadcrumb: () => (
    <Breadcrumb.Root>
      <Breadcrumb.List>
        <Breadcrumb.Item>
          <Breadcrumb.Link href="#home">Home</Breadcrumb.Link>
        </Breadcrumb.Item>
        <Breadcrumb.Separator />
        <Breadcrumb.Item>
          <Breadcrumb.Page>Current</Breadcrumb.Page>
        </Breadcrumb.Item>
      </Breadcrumb.List>
    </Breadcrumb.Root>
  ),
  pagination: () => (
    <Pagination.Root aria-label="Pages">
      <Pagination.List>
        <Pagination.Item>
          <Pagination.Link href="#1" isCurrent>
            1
          </Pagination.Link>
        </Pagination.Item>
        <Pagination.Item>
          <Pagination.Link href="#2">2</Pagination.Link>
        </Pagination.Item>
        <Pagination.Item>
          <Pagination.Link href="#3">3</Pagination.Link>
        </Pagination.Item>
      </Pagination.List>
    </Pagination.Root>
  ),
  chart: () => (
    <Chart.Root>
      <Chart.Caption>Visits</Chart.Caption>
      <Chart.Data summary="Show data table">
        <p>April 120</p>
      </Chart.Data>
    </Chart.Root>
  ),
  radio: () => (
    <RadioGroup.Root aria-label="Plan" defaultValue="free">
      <RadioGroup.Item value="free">
        <RadioGroup.Indicator />
        Free
      </RadioGroup.Item>
      <RadioGroup.Item value="pro">
        <RadioGroup.Indicator />
        Pro
      </RadioGroup.Item>
    </RadioGroup.Root>
  ),
  select: () => (
    <Select.Root items={fruits}>
      <Select.Label>Fruit</Select.Label>
      <Select.Trigger>
        <Select.Value placeholder="Choose" />
        <Select.Icon />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.List>
              {fruits.map((fruit) => (
                <Select.Item key={fruit.value} value={fruit.value}>
                  <Select.ItemText>{fruit.label}</Select.ItemText>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  ),
  'select-invalid': () => (
    <Field.Root invalid>
      <Field.Label>Fruit</Field.Label>
      <Select.Root items={fruits}>
        <Select.Trigger>
          <Select.Value placeholder="Choose" />
        </Select.Trigger>
      </Select.Root>
    </Field.Root>
  ),
  combobox: () => (
    <Field.Root>
      <Field.Label>Fruit</Field.Label>
      <Combobox.Root items={fruits} defaultValue={fruits[0]}>
        <Combobox.InputGroup>
          <Combobox.Input />
          <Combobox.Clear aria-label="Clear fruit" />
          <Combobox.Trigger aria-label="Show fruit options" />
        </Combobox.InputGroup>
        <Combobox.Portal>
          <Combobox.Positioner>
            <Combobox.Popup>
              <Combobox.List>
                {(item: (typeof fruits)[number]) => (
                  <Combobox.Item key={item.value} value={item}>
                    {item.label}
                  </Combobox.Item>
                )}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
    </Field.Root>
  ),
  slider: () => (
    <Slider.Root defaultValue={50} style={{ inlineSize: '14rem' }}>
      <Slider.Label>Volume</Slider.Label>
      <Slider.Control>
        <Slider.Track>
          <Slider.Indicator />
          <Slider.Thumb />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  ),
  collapsible: () => (
    <Collapsible.Root>
      <Collapsible.Trigger>Advanced settings</Collapsible.Trigger>
      <Collapsible.Panel>Details</Collapsible.Panel>
    </Collapsible.Root>
  ),
  accordion: () => (
    <Accordion.Root>
      {['Account', 'Billing', 'Archive'].map((title) => (
        <Accordion.Item key={title} value={title}>
          <Accordion.Header level={3}>
            <Accordion.Trigger>{title}</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel>Details</Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  ),
  tabs: () => (
    <Tabs.Root defaultValue="profile">
      <Tabs.List aria-label="Sections">
        <Tabs.Tab value="profile">Profile</Tabs.Tab>
        <Tabs.Tab value="billing">Billing</Tabs.Tab>
        <Tabs.Indicator />
      </Tabs.List>
      <Tabs.Panel value="profile">Profile panel</Tabs.Panel>
      <Tabs.Panel value="billing">Billing panel</Tabs.Panel>
    </Tabs.Root>
  ),
  'tabs-vertical': () => (
    <Tabs.Root defaultValue="one" orientation="vertical">
      <Tabs.List aria-label="Sections">
        <Tabs.Tab value="one">One</Tabs.Tab>
        <Tabs.Tab value="two">Two</Tabs.Tab>
        <Tabs.Indicator />
      </Tabs.List>
      <Tabs.Panel value="one">One panel</Tabs.Panel>
      <Tabs.Panel value="two">Two panel</Tabs.Panel>
    </Tabs.Root>
  ),
  toggle: () => (
    <p>
      <Toggle>Plain</Toggle> <Toggle defaultPressed>Pressed</Toggle>{' '}
      <Toggle variant="outline">Outline</Toggle>
    </p>
  ),
  'toggle-group': () => (
    <ToggleGroup.Root aria-label="Format" defaultValue={['left', 'right']}>
      <ToggleGroup.Item value="left">Left</ToggleGroup.Item>
      <ToggleGroup.Item value="center">Center</ToggleGroup.Item>
      <ToggleGroup.Item value="right">Right</ToggleGroup.Item>
    </ToggleGroup.Root>
  ),
  calendar: () => (
    <Calendar
      aria-label="Booking"
      mode="range"
      locale="en-US"
      today="2026-11-10"
      defaultMonth="2026-11"
      defaultValue={{ from: '2026-11-12', to: '2026-11-14' }}
    />
  ),
  'calendar-single': () => (
    <Calendar
      aria-label="Date"
      locale="en-US"
      today="2026-11-10"
      defaultMonth="2026-11"
      defaultValue="2026-11-12"
    />
  ),
  'input-group': () => (
    <InputGroup.Root>
      <Input aria-label="Search" />
      <InputGroup.Addon align="inline-end">
        <InputGroup.Button>Run</InputGroup.Button>
      </InputGroup.Addon>
    </InputGroup.Root>
  ),
  'tooltip-trigger': () => (
    <Tooltip.Provider>
      <Tooltip.Root>
        <Tooltip.Trigger>Help</Tooltip.Trigger>
      </Tooltip.Root>
    </Tooltip.Provider>
  ),
  'hover-card-trigger': () => (
    <HoverCard.Root>
      <HoverCard.Trigger href="#profile">Profile</HoverCard.Trigger>
    </HoverCard.Root>
  ),
  popover: () => (
    <Popover.Root>
      <Popover.Trigger>Options</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={8}>
          <Popover.Popup>
            <Popover.Title>Options</Popover.Title>
            <input aria-label="Name" />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  ),
  'popover-empty': () => (
    <Popover.Root>
      <Popover.Trigger>Details</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={8}>
          <Popover.Popup>
            <Popover.Title>Details</Popover.Title>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  ),
  dropdown: () => (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger>Actions</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Positioner sideOffset={4}>
          <DropdownMenu.Popup>
            <DropdownMenu.Item>Edit</DropdownMenu.Item>
            <DropdownMenu.Item>Share</DropdownMenu.Item>
          </DropdownMenu.Popup>
        </DropdownMenu.Positioner>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  ),
  menubar: () => (
    <Menubar.Root aria-label="Main">
      <MenubarMenu label="File">
        <Menubar.Item>Open</Menubar.Item>
      </MenubarMenu>
      <MenubarMenu label="Edit">
        <Menubar.Item>Undo</Menubar.Item>
      </MenubarMenu>
    </Menubar.Root>
  ),
  'navigation-menu': () => (
    <NavigationMenu.Root aria-label="Primary">
      <NavigationMenu.List>
        <NavigationMenu.Item>
          <NavigationMenu.Link href="#home" active>
            Home
          </NavigationMenu.Link>
        </NavigationMenu.Item>
        <NavigationMenu.Item value="products">
          <NavigationMenu.Trigger>
            Products
            <NavigationMenu.Icon />
          </NavigationMenu.Trigger>
          <NavigationMenu.Content>
            <ul aria-label="Products">
              <li>
                <NavigationMenu.Link href="#ui">UI kit</NavigationMenu.Link>
              </li>
              <li>
                <NavigationMenu.Link href="#icons">Icons</NavigationMenu.Link>
              </li>
            </ul>
          </NavigationMenu.Content>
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
  ),
  sidebar: () => (
    <Sidebar.Provider>
      <Sidebar.Root aria-label="Navigation" closeLabel="Close menu">
        <Sidebar.Content>
          <Sidebar.Menu>
            <Sidebar.MenuItem>
              <Sidebar.MenuButton href="#overview" isCurrent>
                Overview
              </Sidebar.MenuButton>
            </Sidebar.MenuItem>
            <Sidebar.MenuItem>
              <Sidebar.MenuButton href="#settings">Settings</Sidebar.MenuButton>
            </Sidebar.MenuItem>
          </Sidebar.Menu>
        </Sidebar.Content>
      </Sidebar.Root>
    </Sidebar.Provider>
  ),
  toast: () => (
    <Toast.Provider>
      <AddToasts />
      <Toast.Portal>
        <Toast.Viewport>
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  ),
};

export function FocusContrastFixture({ name }: { name: string }) {
  return (
    <main
      className="fixture-focus-contrast"
      style={{ padding: '3rem', maxInlineSize: '32rem' }}
    >
      <h1>Focus contrast: {name}</h1>
      <Button>Before case</Button>
      <div style={{ marginBlock: '2rem' }}>{cases[name]?.()}</div>
    </main>
  );
}
