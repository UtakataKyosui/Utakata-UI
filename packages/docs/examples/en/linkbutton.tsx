import { Flex, LinkButton } from '@utakata-ui/react';

// Goes to another page. It looks like a Button but stays a native link.
export default function LinkButtonExample() {
  return (
    <Flex g="0.75rem" fxw="wrap" ai="center">
      <LinkButton href="#signup">Create an account</LinkButton>
      <LinkButton href="#pricing" variant="outline" size="sm">
        See pricing plans
      </LinkButton>
      <LinkButton
        href="https://github.com/UtakataKyosui/Utakata-UI"
        target="_blank"
        variant="secondary"
      >
        GitHub repository (opens in a new tab)
      </LinkButton>
    </Flex>
  );
}
