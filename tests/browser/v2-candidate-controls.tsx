import { Button, Field, IconButton } from '@utakata-ui/react';
import { type ComponentPropsWithoutRef, forwardRef } from 'react';
import './v2-candidate.css';

type Size = 'sm' | 'md' | 'lg';
type Width = 'hug' | 'fill';

type CandidateButtonProps = Pick<
  ComponentPropsWithoutRef<typeof Button>,
  'children' | 'type' | 'variant' | 'className' | 'onClick'
> & {
  size?: Size;
  width?: Width;
  w?: never;
};

const CandidateButton = forwardRef<HTMLElement, CandidateButtonProps>(
  function CandidateButton({ size = 'md', width = 'hug', ...props }, ref) {
    return (
      <Button
        {...props}
        ref={ref}
        data-candidate-size={size}
        data-candidate-width={width}
      />
    );
  },
);

type CandidateIconProps = Pick<
  ComponentPropsWithoutRef<typeof IconButton>,
  'icon' | 'label' | 'variant' | 'className' | 'type' | 'onClick'
> & { size?: Size };

const CandidateIcon = forwardRef<HTMLElement, CandidateIconProps>(
  function CandidateIcon({ size = 'md', ...props }, ref) {
    return (
      <IconButton
        {...props}
        ref={ref}
        data-candidate-size={size}
        data-candidate-square=""
      />
    );
  },
);

type CandidateControlProps = Pick<
  ComponentPropsWithoutRef<typeof Field.Control>,
  'name' | 'value' | 'defaultValue' | 'onValueChange' | 'type' | 'className'
> & { controlSize?: Size; w?: never };

const CandidateControl = forwardRef<HTMLElement, CandidateControlProps>(
  function CandidateControl({ controlSize = 'md', ...props }, ref) {
    return (
      <Field.Control
        {...props}
        ref={ref}
        data-candidate-size={controlSize}
        data-candidate-control=""
      />
    );
  },
);

export const candidateControls = {
  Button: CandidateButton,
  IconButton: CandidateIcon,
  Control: CandidateControl,
};
