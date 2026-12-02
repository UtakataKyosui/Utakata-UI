import { Button, Field, Stack } from '@utakata-ui/react';
import { Effect } from 'effect';
import {
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  demoDirectory,
  type Locale,
  labels,
  type Operation,
  type Run,
  request,
  statusText,
  type ViewState,
} from './operations.js';

const directory = demoDirectory();
const runDemo: Run = (operation, input) =>
  request(operation, input).pipe(Effect.provide(directory));

function useRequest(operation: Operation, run: Run) {
  const [state, setState] = useState<ViewState>({ status: 'idle', cities: [] });
  const pending = useRef<AbortController | null>(null);

  const interrupt = useCallback(() => {
    const current = pending.current;
    pending.current = null;
    current?.abort();
  }, []);

  useEffect(() => interrupt, [interrupt]);

  async function start(value: string) {
    if (operation === 'save' && pending.current) return;

    interrupt();
    const input = value.trim();
    if (!input) {
      setState({ status: 'idle', cities: [] });
      return;
    }

    const controller = new AbortController();
    pending.current = controller;
    setState({ status: 'pending', cities: [] });

    const outcome = await Effect.runPromise(run(operation, input), {
      signal: controller.signal,
    }).catch(() => ({ status: 'failed' as const, cities: [] }));
    // Revoking ownership before abort also handles transports that finish late.
    if (pending.current !== controller) return;
    pending.current = null;
    setState(outcome);
  }

  function cancel() {
    if (!pending.current) return;
    interrupt();
    setState({ status: 'cancelled', cities: [] });
  }

  return {
    state,
    start,
    cancel,
    clearFeedback: () => setState({ status: 'idle', cities: [] }),
  };
}

export function SaveRecipe({
  locale,
  run = runDemo,
}: {
  locale: Locale;
  run?: Run;
}) {
  const copy = labels[locale].save;
  const { state, start, cancel, clearFeedback } = useRequest('save', run);
  const saving = state.status === 'pending';
  const rejected = state.status === 'rejected';

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = new FormData(event.currentTarget).get('displayName');
    if (typeof input === 'string') void start(input);
  }

  return (
    <form
      data-effect-save=""
      style={{ display: 'grid', gap: '0.75rem', maxWidth: '28rem' }}
      onSubmit={submit}
    >
      <Field.Root name="displayName" invalid={rejected}>
        <Field.Label>{copy.label}</Field.Label>
        <Field.Control
          required
          pattern={'.*\\S.*'}
          readOnly={saving}
          onChange={() => {
            if (state.status !== 'idle' && !saving) clearFeedback();
          }}
        />
        <Field.Description>{copy.hint}</Field.Description>
        <Field.Error match={rejected}>{copy.rejected}</Field.Error>
      </Field.Root>
      <Button type="submit" disabled={saving} focusableWhenDisabled>
        {copy.submit}
      </Button>
      <Button
        type="button"
        disabled={!saving}
        focusableWhenDisabled
        onClick={cancel}
      >
        {copy.cancel}
      </Button>
      <p role="status">{statusText(locale, 'save', state)}</p>
    </form>
  );
}

export function SearchRecipe({
  locale,
  run = runDemo,
}: {
  locale: Locale;
  run?: Run;
}) {
  const copy = labels[locale].search;
  const { state, start, cancel } = useRequest('search', run);

  return (
    <Stack style={{ gap: '0.75rem', maxWidth: '28rem' }}>
      <Field.Root>
        <Field.Label>{copy.label}</Field.Label>
        <Field.Control
          type="search"
          onChange={(event) => void start(event.currentTarget.value)}
        />
        <Field.Description>{copy.hint}</Field.Description>
      </Field.Root>
      <Button
        type="button"
        disabled={state.status !== 'pending'}
        focusableWhenDisabled
        onClick={cancel}
      >
        {copy.cancel}
      </Button>
      <p role="status">{statusText(locale, 'search', state)}</p>
      {state.status === 'success' && state.cities.length > 0 && (
        <ul>
          {state.cities.map((city) => (
            <li key={city}>{city}</li>
          ))}
        </ul>
      )}
    </Stack>
  );
}
