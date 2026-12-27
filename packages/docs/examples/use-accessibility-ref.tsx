import { useAccessibilityRef } from '@utakata-ui/react/hooks';
import { type ComponentPropsWithoutRef, forwardRef, useId } from 'react';

type ColorInputProps = Omit<ComponentPropsWithoutRef<'input'>, 'type'>;

/** ネイティブの色選択。キーボード操作はブラウザーが提供します。 */
const ColorInput = forwardRef<HTMLInputElement, ColorInputProps>(
  function ColorInput(props, ref) {
    const accessibilityRef = useAccessibilityRef(
      {
        name: 'ColorInput',
        fix: 'label を付けるか、aria-label を渡してください。',
      },
      ref,
    );
    return <input {...props} ref={accessibilityRef} type="color" />;
  },
);

export default function UseAccessibilityRefExample() {
  const id = useId();
  return (
    <>
      <label htmlFor={id}>アクセントカラー</label>{' '}
      <ColorInput id={id} name="accent" defaultValue="#1d4ed8" />
    </>
  );
}
