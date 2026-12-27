import { useAccessibilityRef } from '@utakata-ui/react/hooks';
import { type ComponentPropsWithoutRef, forwardRef, useId } from 'react';

type ColorInputProps = Omit<ComponentPropsWithoutRef<'input'>, 'type'>;

/** Native color picker: the browser provides its keyboard behavior. */
const ColorInput = forwardRef<HTMLInputElement, ColorInputProps>(
  function ColorInput(props, ref) {
    const accessibilityRef = useAccessibilityRef(
      { name: 'ColorInput', fix: 'Add a label or pass aria-label.' },
      ref,
    );
    return <input {...props} ref={accessibilityRef} type="color" />;
  },
);

export default function UseAccessibilityRefExample() {
  const id = useId();
  return (
    <>
      <label htmlFor={id}>Accent color</label>{' '}
      <ColorInput id={id} name="accent" defaultValue="#1d4ed8" />
    </>
  );
}
