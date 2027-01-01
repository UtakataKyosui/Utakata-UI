import { type Ref, useCallback, useLayoutEffect, useRef } from 'react';

// Replaced by consumer bundlers, as with React; no Node typings at runtime.
declare const process: { env: { NODE_ENV?: string } };

/**
 * `useLayoutEffect` that does nothing on the server, where effects never run.
 * React 18 warns when server rendering calls `useLayoutEffect` itself. Same
 * pattern as Base UI.
 */
export const useIsoLayoutEffect: typeof useLayoutEffect =
  typeof document === 'undefined' ? () => {} : useLayoutEffect;

/** Describes a control whose accessible name is checked in development. */
interface DiagnosticTarget {
  /** Public part name used in warning messages, e.g. "Input". */
  name: string;
  /** Remediation appended to a missing-name warning. */
  fix: string;
  /** Whether visible text content is a valid name source, as for buttons. */
  nameFromContent?: boolean;
  /**
   * Whether an explicit name (`aria-label`, `aria-labelledby`) must contain
   * the visible text content (WCAG 2.5.3 Label in Name).
   */
  labelInName?: boolean;
}

const builtInTargets = {
  Button: {
    name: 'Button',
    fix: 'Provide visible text, aria-label, or a valid aria-labelledby.',
    nameFromContent: true,
  },
  'Field.Control': {
    name: 'Field.Control',
    fix: 'Associate a Field.Label or another accessible label.',
  },
  'Dialog.Popup': {
    name: 'Dialog.Popup',
    fix: 'Provide a Dialog.Title or another accessible label.',
  },
} as const satisfies Record<string, DiagnosticTarget>;

type Component = keyof typeof builtInTargets | DiagnosticTarget;

function resolveTarget(component: Component): DiagnosticTarget {
  return typeof component === 'string' ? builtInTargets[component] : component;
}

// Checks common name sources, not the complete Accessible Name algorithm.
// Browser/axe checks remain necessary for complex markup and CSS content.
function textAlternative(element: Element, referenced = false): string {
  if (
    !referenced &&
    (element.getAttribute('aria-hidden') === 'true' ||
      element.hasAttribute('hidden') ||
      element.ownerDocument.defaultView?.getComputedStyle(element).display ===
        'none')
  )
    return '';
  const explicit = element.getAttribute('aria-label')?.trim();
  if (explicit) return explicit;
  if (element.tagName === 'IMG') return element.getAttribute('alt') ?? '';
  return contentText(element, referenced);
}

// Text of the children only, ignoring the element's own aria-label.
function contentText(element: Element, referenced = false): string {
  return Array.from(element.childNodes)
    .map((child) =>
      child.nodeType === 3
        ? child.textContent
        : child.nodeType === 1
          ? textAlternative(child as Element, referenced)
          : '',
    )
    .join(' ')
    .trim();
}

function joinText(nodes: Iterable<Element>): string {
  return Array.from(nodes, (node) => textAlternative(node, true))
    .join(' ')
    .trim();
}

function labelledByName(element: HTMLElement): string | undefined {
  const doc = element.ownerDocument;
  const references = (element.getAttribute('aria-labelledby') ?? '')
    .trim()
    .split(/\s+/)
    .map((id) => doc.getElementById(id))
    .filter((node): node is HTMLElement => node !== null);
  return references.length ? joinText(references) : undefined;
}

function nameSource(element: HTMLElement, target: DiagnosticTarget): string {
  const referenced = labelledByName(element);
  if (referenced !== undefined) return referenced;
  const labels =
    'labels' in element
      ? (element.labels as NodeListOf<HTMLLabelElement> | null)
      : null;
  return (
    element.getAttribute('aria-label')?.trim() ||
    joinText(labels ?? []) ||
    (target.nameFromContent ? textAlternative(element) : '') ||
    element.getAttribute('title')?.trim() ||
    ''
  );
}

// Text as displayed: skips visually hidden elements and images, but keeps
// aria-hidden text and ignores descendant aria-labels, which are not what
// sighted users read. Inline elements join without a separator so a word split
// across spans ("<span>Sign</span>up") stays one word.
function visibleText(element: Element): string {
  return Array.from(element.childNodes)
    .map((child) => {
      if (child.nodeType === 3) return child.textContent ?? '';
      if (child.nodeType !== 1) return '';
      const node = child as Element;
      if (node.tagName === 'BR') return ' ';
      if (node.tagName === 'IMG' || node.hasAttribute('hidden')) return '';
      const display =
        node.ownerDocument.defaultView?.getComputedStyle(node).display ??
        'inline';
      if (display === 'none') return '';
      const text = visibleText(node);
      return display === 'inline' || display === 'contents'
        ? text
        : ` ${text} `;
    })
    .join('');
}

// A referenced label's name, as textAlternative(node, true) reads it (own and
// descendant aria-labels, image alt, hidden text), but with inline elements
// joined without a separator, as in visibleText. A label split across spans
// ("<span>新規</span><span>登録</span>") then matches the same text shown in
// the control.
function referencedText(element: Element): string {
  const explicit = element.getAttribute('aria-label')?.trim();
  if (explicit) return explicit;
  if (element.tagName === 'IMG') return element.getAttribute('alt') ?? '';
  return Array.from(element.childNodes)
    .map((child) => {
      if (child.nodeType === 3) return child.textContent ?? '';
      if (child.nodeType !== 1) return '';
      const node = child as Element;
      if (node.tagName === 'BR') return ' ';
      const display =
        node.ownerDocument.defaultView?.getComputedStyle(node).display ??
        'inline';
      const text = referencedText(node);
      return display === 'inline' || display === 'contents'
        ? text
        : ` ${text} `;
    })
    .join('');
}

// The explicit name as compared with the visible text.
function comparableName(element: HTMLElement, name: string): string {
  const doc = element.ownerDocument;
  const references = (element.getAttribute('aria-labelledby') ?? '')
    .trim()
    .split(/\s+/)
    .map((id) => doc.getElementById(id))
    .filter((node): node is HTMLElement => node !== null);
  if (!references.length) return name;
  return references.map(referencedText).join(' ');
}

function normalized(text: string): string {
  return text.replace(/\s+/g, ' ').trim().toLowerCase();
}

function diagnose(element: HTMLElement, target: DiagnosticTarget): string {
  const issues: string[] = [];
  const doc = element.ownerDocument;
  for (const attribute of ['aria-labelledby', 'aria-describedby']) {
    const value = element.getAttribute(attribute);
    if (value === null) continue;
    const ids = value.trim().split(/\s+/).filter(Boolean);
    if (!ids.length || ids.some((id) => !doc.getElementById(id)))
      issues.push(
        `${attribute} must reference existing elements with nonempty IDs.`,
      );
  }
  const name = nameSource(element, target);
  if (!name) issues.push(`No accessible name source was found. ${target.fix}`);
  else if (
    target.labelInName &&
    (element.hasAttribute('aria-label') ||
      element.hasAttribute('aria-labelledby'))
  ) {
    // Only an explicit name can drift from the visible text; a name computed
    // from the content is the content.
    const visible = visibleText(element).replace(/\s+/g, ' ').trim();
    if (
      visible &&
      !normalized(comparableName(element, name)).includes(normalized(visible))
    )
      issues.push(
        `The accessible name "${name}" does not contain the visible text "${visible}". Start aria-label or aria-labelledby with the visible text, or remove it, so people who use speech input can activate the control by what they see (WCAG 2.5.3).`,
      );
  }
  return issues.join(' ');
}

type Watch = {
  checks: Set<() => void>;
  observer: MutationObserver;
  timer: ReturnType<typeof setTimeout> | undefined;
};
// One development-only observer per document also handles external labels/portals.
const documents = new WeakMap<Document, Watch>();

/** Last message per element, so re-attaching a ref does not repeat it. */
type Reported = { element: HTMLElement; message: string };

function observe(
  element: HTMLElement,
  target: DiagnosticTarget,
  reported: Reported,
) {
  const doc = element.ownerDocument;
  const check = () => {
    if (!element.isConnected) return;
    const message = diagnose(element, target);
    if (message && message !== reported.message)
      console.warn(`[Utakata-UI a11y] ${target.name}: ${message}`);
    reported.message = message;
  };
  let entry = documents.get(doc);
  if (!entry) {
    const checks = new Set<() => void>();
    const observer = new MutationObserver(() => {
      const current = documents.get(doc);
      if (!current || current.timer !== undefined) return;
      current.timer = setTimeout(() => {
        current.timer = undefined;
        for (const run of checks) run();
      }, 0);
    });
    entry = { checks, observer, timer: undefined };
    documents.set(doc, entry);
    observer.observe(doc, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [
        'id',
        'aria-label',
        'aria-labelledby',
        'aria-describedby',
        'aria-hidden',
        'hidden',
        'alt',
        'title',
        'for',
        'style',
        'class',
      ],
    });
  }
  entry.checks.add(check);
  // Sibling labels and Base UI's generated IDs must commit before inspection.
  const initial = setTimeout(check, 0);
  return () => {
    clearTimeout(initial);
    entry.checks.delete(check);
    if (!entry.checks.size) {
      entry.observer.disconnect();
      clearTimeout(entry.timer);
      documents.delete(doc);
    }
  };
}

export function useAccessibilityRef<T extends HTMLElement>(
  component: Component,
  forwardedRef: Ref<T> | undefined,
) {
  const cleanup = useRef<(() => void) | undefined>(undefined);
  const refCleanup = useRef<(() => void) | undefined>(undefined);
  const reported = useRef<Reported | undefined>(undefined);
  return useCallback(
    (element: T | null) => {
      cleanup.current?.();
      cleanup.current = undefined;
      if (typeof forwardedRef === 'function') {
        if (!element && refCleanup.current) {
          refCleanup.current();
          refCleanup.current = undefined;
        } else {
          const result: unknown = forwardedRef(element);
          refCleanup.current =
            typeof result === 'function' ? (result as () => void) : undefined;
        }
      } else if (forwardedRef) forwardedRef.current = element;
      if (element && process.env.NODE_ENV !== 'production') {
        if (reported.current?.element !== element)
          reported.current = { element, message: '' };
        cleanup.current = observe(
          element,
          resolveTarget(component),
          reported.current,
        );
      }
    },
    [component, forwardedRef],
  );
}
