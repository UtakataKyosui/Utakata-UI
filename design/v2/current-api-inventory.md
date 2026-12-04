# 現行 React API と依存範囲

[#181](https://github.com/UtakataKyosui/Utakata-UI/issues/181) の棚卸し。対象は `84781f2a6a54024901b81710b40d3acddc6bf9df`、workspace の `@utakata-ui/react@1.1.0`。ロック済みは `@base-ui/react@1.9.0`、`lism-css@1.1.0`、React / React DOM `19.3.1`、TypeScript `5.9.3`、Playwright `1.64.1`。React の peer 下限は `18.3.1`。 [パッケージ定義](../../packages/react/package.json) · [ロックファイル](../../pnpm-lock.yaml)

## 依存が担う範囲

| 層 | 現行の役割 | 主な検証 |
| --- | --- | --- |
| Lism CSS | `lism-css/main.css` が Reset、変数、レイアウト、ユーティリティを提供。公開の Box 等は Lism の再公開 | [Lism browser fixture](../../tests/browser/lism-fixture.tsx) · [描画テスト](../../tests/browser/lism.spec.ts) |
| Utakata CSS | Lism の Reset と共存し、`utakata.tokens` と `utakata.components` のレイヤーで標準テーマと部品を定義 | [配布 CSS](../../packages/react/src/styles/styles.css) · [状態検証](../../tests/browser/interaction-states.spec.ts) |
| Base UI | 複合部品の制御／非制御、状態、Portal、キーボード・フォーカス・Dismiss を提供 | [クロスブラウザー検証](../../tests/browser/cross-browser.spec.ts) · [支援技術の対象範囲](../../ACCESSIBILITY-TOOLS.md) |
| 包装と診断 | コンポーネントの型が先行し、残った Lism Props を `withLism` が変換。診断は対象 DOM の名前・参照等を確認 | [withLism](../../packages/react/src/components/lism.tsx) · [診断](../../packages/react/src/components/accessibility.ts) · [配布物検証](../../scripts/verify-react-package.mjs) |
| メタデータ | 公開 manifest、品質ルール、評価出力を保持。ドキュメントと MCP の原本 | [manifest](../../packages/react/src/metadata/manifest.ts) · [品質ルール](../../packages/react/src/metadata/quality.ts) |

`withLism` は DOM ラッパーを足さない。公開の callback は Base UI の state が渡る位置で評価し、class の戻り値に Lism のクラスを連結、style の戻り値には Lism の style を後からマージする。同名キーのうち既存 DOM 属性を維持するものは `nativeKeys` を参照する。

## 映像・動作へ影響する公開 export

公開型を基準にした一覧。「Lism」はレイアウト Props（`g` を代表に確認）の公開有無、「値」は文字列／style オブジェクト、「callback 可」はその部品が持つ状態を受ける関数も公開されることを示す。Portal の callback は Base UI 由来。Provider 等にスタイル Props が無い場合は、スタイルを実 DOM 側で指定する。

| export / part | Lism | className | style | 定義 |
| --- | --- | --- | --- | --- |
| `Box` | 有 | 値 | 値 | [Lism](https://lism-css.com/) |
| `Container` | 有 | 値 | 値 | [Lism](https://lism-css.com/) |
| `Flex` | 有 | 値 | 値 | [Lism](https://lism-css.com/) |
| `Frame` | 有 | 値 | 値 | [Lism](https://lism-css.com/) |
| `Grid` | 有 | 値 | 値 | [Lism](https://lism-css.com/) |
| `Heading` | 有 | 値 | 値 | [Lism](https://lism-css.com/) |
| `Stack` | 有 | 値 | 値 | [Lism](https://lism-css.com/) |
| `Text` | 有 | 値 | 値 | [Lism](https://lism-css.com/) |
| `Accordion.Root`、`Accordion.Item`、`Accordion.Header`、`Accordion.Trigger`、`Accordion.Panel` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/Accordion.tsx) |
| `Alert.Root`、`Alert.Title`、`Alert.Description`、`Alert.Feedback` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/Alert.tsx) |
| `AlertDialog.Root` | — | — | — | [ソース](../../packages/react/src/components/AlertDialog.tsx) |
| `AlertDialog.Trigger`、`AlertDialog.Close` | 有 | callback 可 | callback 可 | [ソース](../../packages/react/src/components/AlertDialog.tsx) |
| `AlertDialog.Portal` | — | callback 可 | callback 可 | [ソース](../../packages/react/src/components/AlertDialog.tsx) |
| `AlertDialog.Backdrop`、`AlertDialog.Popup`、`AlertDialog.Title`、`AlertDialog.Description` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/AlertDialog.tsx) |
| `Avatar.Root`、`Avatar.Image`、`Avatar.Fallback` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/Avatar.tsx) |
| `Badge` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/Badge.tsx) |
| `Breadcrumb.Root`、`Breadcrumb.List`、`Breadcrumb.Item`、`Breadcrumb.Link`、`Breadcrumb.Page`、`Breadcrumb.Separator`、`Breadcrumb.Ellipsis` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/Breadcrumb.tsx) |
| `Button` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/Button.tsx) |
| `ButtonGroup` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/ButtonGroup.tsx) |
| `Calendar` | — | 値 | 値 | [ソース](../../packages/react/src/components/Calendar.tsx) |
| `Card.Root`、`Card.Header`、`Card.Title`、`Card.Description`、`Card.Content`、`Card.Footer` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/Card.tsx) |
| `Carousel` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/Carousel.tsx) |
| `Chart.Root`、`Chart.Caption`、`Chart.Description`、`Chart.Plot`、`Chart.Legend`、`Chart.LegendItem`、`Chart.Data` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/Chart.tsx) |
| `Chart.Marker` | — | 値 | 値 | [ソース](../../packages/react/src/components/Chart.tsx) |
| `Checkbox.Root`、`Checkbox.Indicator` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/Checkbox.tsx) |
| `Collapsible.Root`、`Collapsible.Trigger`、`Collapsible.Panel` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/Collapsible.tsx) |
| `Combobox.Root`、`Combobox.Collection` | — | — | — | [ソース](../../packages/react/src/components/Combobox.tsx) |
| `Combobox.InputGroup`、`Combobox.Input`、`Combobox.Trigger`、`Combobox.Clear`、`Combobox.Positioner`、`Combobox.Popup`、`Combobox.List`、`Combobox.Empty`、`Combobox.Item`、`Combobox.ItemIndicator`、`Combobox.Group`、`Combobox.GroupLabel` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/Combobox.tsx) |
| `Combobox.Portal` | — | callback 可 | callback 可 | [ソース](../../packages/react/src/components/Combobox.tsx) |
| `Command.Root`、`Command.Collection` | — | — | — | [ソース](../../packages/react/src/components/Command.tsx) |
| `Command.Panel`、`Command.Shortcut` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/Command.tsx) |
| `Command.Input`、`Command.List`、`Command.Empty`、`Command.Group`、`Command.GroupLabel`、`Command.Item`、`Command.Separator` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/Command.tsx) |
| `ContextMenu.Root` | — | — | — | [ソース](../../packages/react/src/components/ContextMenu.tsx) |
| `ContextMenu.Trigger`、`ContextMenu.Positioner`、`ContextMenu.Popup`、`ContextMenu.Item`、`ContextMenu.Group`、`ContextMenu.GroupLabel`、`ContextMenu.Separator` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/ContextMenu.tsx) |
| `ContextMenu.Portal` | — | callback 可 | callback 可 | [ソース](../../packages/react/src/components/ContextMenu.tsx) |
| `DatePicker` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/DatePicker.tsx) |
| `Dialog.Root` | — | — | — | [ソース](../../packages/react/src/components/Dialog.tsx) |
| `Dialog.Trigger`、`Dialog.Close` | 有 | callback 可 | callback 可 | [ソース](../../packages/react/src/components/Dialog.tsx) |
| `Dialog.Portal` | — | callback 可 | callback 可 | [ソース](../../packages/react/src/components/Dialog.tsx) |
| `Dialog.Backdrop`、`Dialog.Popup`、`Dialog.Title`、`Dialog.Description` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/Dialog.tsx) |
| `Drawer.Root` | — | — | — | [ソース](../../packages/react/src/components/Drawer.tsx) |
| `Drawer.Trigger`、`Drawer.Close` | 有 | callback 可 | callback 可 | [ソース](../../packages/react/src/components/Drawer.tsx) |
| `Drawer.Portal` | — | callback 可 | callback 可 | [ソース](../../packages/react/src/components/Drawer.tsx) |
| `Drawer.Backdrop`、`Drawer.Popup`、`Drawer.Title`、`Drawer.Description` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/Drawer.tsx) |
| `DropdownMenu.Root` | — | — | — | [ソース](../../packages/react/src/components/DropdownMenu.tsx) |
| `DropdownMenu.Trigger`、`DropdownMenu.Positioner`、`DropdownMenu.Popup`、`DropdownMenu.Item`、`DropdownMenu.Group`、`DropdownMenu.GroupLabel`、`DropdownMenu.Separator` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/DropdownMenu.tsx) |
| `DropdownMenu.Portal` | — | callback 可 | callback 可 | [ソース](../../packages/react/src/components/DropdownMenu.tsx) |
| `Empty.Root`、`Empty.Title`、`Empty.Description`、`Empty.Actions` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/Empty.tsx) |
| `Field.Root`、`Field.Label`、`Field.Control`、`Field.Description`、`Field.Error` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/Field.tsx) |
| `HoverCard.Root` | — | — | — | [ソース](../../packages/react/src/components/HoverCard.tsx) |
| `HoverCard.Trigger`、`HoverCard.Positioner`、`HoverCard.Popup`、`HoverCard.Arrow` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/HoverCard.tsx) |
| `HoverCard.Portal` | — | callback 可 | callback 可 | [ソース](../../packages/react/src/components/HoverCard.tsx) |
| `IconButton` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/IconButton.tsx) |
| `Input` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/Input.tsx) |
| `InputGroup.Root`、`InputGroup.Addon`、`InputGroup.Text` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/InputGroup.tsx) |
| `InputGroup.Button` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/InputGroup.tsx) |
| `InputOTP.Root`、`InputOTP.Slot`、`InputOTP.Separator` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/InputOTP.tsx) |
| `Item.Group`、`Item.Root`、`Item.Icon`、`Item.Body`、`Item.Title`、`Item.Description`、`Item.Meta`、`Item.Actions`、`Item.Link`、`Item.Button` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/Item.tsx) |
| `Kbd` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/Kbd.tsx) |
| `KbdGroup` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/Kbd.tsx) |
| `DirectionProvider` | — | — | — | [ソース](../../packages/react/src/components/Menubar.tsx) |
| `Menubar.Root`、`Menubar.Trigger`、`Menubar.Positioner`、`Menubar.Popup`、`Menubar.Item`、`Menubar.Group`、`Menubar.GroupLabel`、`Menubar.Separator`、`Menubar.SubmenuTrigger` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/Menubar.tsx) |
| `Menubar.Menu`、`Menubar.SubmenuRoot` | — | — | — | [ソース](../../packages/react/src/components/Menubar.tsx) |
| `Menubar.Portal` | — | callback 可 | callback 可 | [ソース](../../packages/react/src/components/Menubar.tsx) |
| `NativeSelect` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/NativeSelect.tsx) |
| `NavigationMenu.Root`、`NavigationMenu.List`、`NavigationMenu.Item`、`NavigationMenu.Trigger`、`NavigationMenu.Icon`、`NavigationMenu.Content`、`NavigationMenu.Link`、`NavigationMenu.Positioner`、`NavigationMenu.Popup`、`NavigationMenu.Viewport` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/NavigationMenu.tsx) |
| `NavigationMenu.Portal` | — | callback 可 | callback 可 | [ソース](../../packages/react/src/components/NavigationMenu.tsx) |
| `Pagination.Root`、`Pagination.List`、`Pagination.Item`、`Pagination.Link`、`Pagination.Previous`、`Pagination.Next`、`Pagination.Ellipsis` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/Pagination.tsx) |
| `Popover.Root` | — | — | — | [ソース](../../packages/react/src/components/Popover.tsx) |
| `Popover.Trigger`、`Popover.Positioner`、`Popover.Popup`、`Popover.Arrow`、`Popover.Title`、`Popover.Description`、`Popover.Close` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/Popover.tsx) |
| `Popover.Portal` | — | callback 可 | callback 可 | [ソース](../../packages/react/src/components/Popover.tsx) |
| `Progress.Root`、`Progress.Track`、`Progress.Indicator`、`Progress.Label`、`Progress.Value` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/Progress.tsx) |
| `RadioGroup.Root`、`RadioGroup.Item`、`RadioGroup.Indicator` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/RadioGroup.tsx) |
| `Resizable.Group`、`Resizable.Panel`、`Resizable.Handle` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/Resizable.tsx) |
| `ScrollArea` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/ScrollArea.tsx) |
| `Select.Root` | — | — | — | [ソース](../../packages/react/src/components/Select.tsx) |
| `Select.Label`、`Select.Trigger`、`Select.Value`、`Select.Icon`、`Select.Positioner`、`Select.Popup`、`Select.List`、`Select.Item`、`Select.ItemText`、`Select.ItemIndicator`、`Select.Group`、`Select.GroupLabel` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/Select.tsx) |
| `Select.Portal` | — | callback 可 | callback 可 | [ソース](../../packages/react/src/components/Select.tsx) |
| `Separator` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/Separator.tsx) |
| `Sheet.Root` | — | — | — | [ソース](../../packages/react/src/components/Sheet.tsx) |
| `Sheet.Trigger`、`Sheet.Close` | 有 | callback 可 | callback 可 | [ソース](../../packages/react/src/components/Sheet.tsx) |
| `Sheet.Portal` | — | callback 可 | callback 可 | [ソース](../../packages/react/src/components/Sheet.tsx) |
| `Sheet.Backdrop`、`Sheet.Popup`、`Sheet.Title`、`Sheet.Description` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/Sheet.tsx) |
| `Sidebar.Provider`、`Sidebar.Root`、`Sidebar.Header`、`Sidebar.Content`、`Sidebar.Footer`、`Sidebar.Group`、`Sidebar.GroupLabel`、`Sidebar.Menu`、`Sidebar.MenuItem`、`Sidebar.MenuButton` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/Sidebar.tsx) |
| `Sidebar.Trigger` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/Sidebar.tsx) |
| `sidebarMobileBreakpoint` | — | — | — | [ソース](../../packages/react/src/components/Sidebar.tsx) |
| `useSidebar` | — | — | — | [ソース](../../packages/react/src/components/Sidebar.tsx) |
| `Skeleton` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/Skeleton.tsx) |
| `Slider.Root`、`Slider.Label`、`Slider.Value`、`Slider.Control`、`Slider.Track`、`Slider.Indicator`、`Slider.Thumb` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/Slider.tsx) |
| `Spinner` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/Spinner.tsx) |
| `Switch.Root`、`Switch.Thumb` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/Switch.tsx) |
| `Table.Container`、`Table.Root`、`Table.Caption`、`Table.Header`、`Table.Body`、`Table.Footer`、`Table.Row`、`Table.Head`、`Table.Cell` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/Table.tsx) |
| `Tabs.Root`、`Tabs.List`、`Tabs.Tab`、`Tabs.Panel`、`Tabs.Indicator` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/Tabs.tsx) |
| `Textarea` | 有 | 値 | 値 | [ソース](../../packages/react/src/components/Textarea.tsx) |
| `Toast.Provider` | — | — | — | [ソース](../../packages/react/src/components/Toast.tsx) |
| `Toast.Portal` | — | callback 可 | callback 可 | [ソース](../../packages/react/src/components/Toast.tsx) |
| `Toast.Viewport`、`Toast.Root`、`Toast.Content`、`Toast.Title`、`Toast.Description`、`Toast.Action`、`Toast.Close` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/Toast.tsx) |
| `useToastManager` | — | — | — | [ソース](../../packages/react/src/components/Toast.tsx) |
| `Toggle` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/Toggle.tsx) |
| `ToggleGroup.Root`、`ToggleGroup.Item` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/ToggleGroup.tsx) |
| `Tooltip.Provider`、`Tooltip.Root` | — | — | — | [ソース](../../packages/react/src/components/Tooltip.tsx) |
| `Tooltip.Trigger`、`Tooltip.Positioner`、`Tooltip.Popup`、`Tooltip.Arrow` | 有 | 値 | callback 可 | [ソース](../../packages/react/src/components/Tooltip.tsx) |
| `Tooltip.Portal` | — | callback 可 | callback 可 | [ソース](../../packages/react/src/components/Tooltip.tsx) |
| `componentManifest` | — | — | — | [ソース](../../packages/react/src/metadata/manifest.ts) |
| `evaluateQuality` | — | — | — | [ソース](../../packages/react/src/metadata/quality.ts) |
| `formatQualityReport` | — | — | — | [ソース](../../packages/react/src/metadata/quality.ts) |
| `qualityRules` | — | — | — | [ソース](../../packages/react/src/metadata/quality.ts) |
| `matchRequest` | — | — | — | [ソース](../../packages/react/src/request.ts) |

## 型とサブパス

公開の Props・状態・サイズ／variant の型は [公開入口](../../packages/react/src/index.ts) の `export type` が原本で、表と同じコンポーネントおよびメタデータへ解決される。`LismProps`・`LismStyleProps`・`WithLismProps` は [styling](../../packages/react/src/styling.ts)、`RequestState`・`RequestViews` は [request](../../packages/react/src/request.ts) を参照。 `./styles.css` は CSS、`./manifest` はメタデータ export の別入口。

各 DOM 部品はテーマと入力経路のカバレッジを [coverage](../../tests/browser/coverage.ts) で追う。pack の型・SSR、実ブラウザーのスタイル・操作、支援技術の出力は個別の証拠として扱う。この棚卸しは新規の実行結果を追加しない。
