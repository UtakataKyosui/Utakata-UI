import {
  Alert,
  Button,
  Dialog,
  Field,
  matchRequest,
  Stack,
} from '@utakata-ui/react';
import { Effect, Exit } from 'effect';
import {
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  canRetry,
  demoDirectory,
  isFieldError,
  type Locale,
  labels,
  type Operation,
  type Run,
  request,
  runRequest,
  type ViewState,
  views,
} from './operations.js';

const directory = demoDirectory();
const runDemo: Run = (operation, input) =>
  request(operation, input).pipe(Effect.provide(directory));

function useRequest(operation: Operation, run: Run) {
  const [state, setState] = useState<ViewState>({ status: 'idle' });
  const pending = useRef<AbortController | null>(null);
  const lastInput = useRef('');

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
    lastInput.current = input;
    if (!input) {
      setState({ status: 'idle' });
      return;
    }

    const controller = new AbortController();
    pending.current = controller;
    setState({ status: 'pending' });

    const exit = await Effect.runPromiseExit(
      runRequest(run, operation, input),
      {
        signal: controller.signal,
      },
    );
    // Revoking ownership before abort also handles transports that finish late.
    if (pending.current !== controller) return;
    pending.current = null;
    const outcome = Exit.isSuccess(exit)
      ? exit.value
      : { status: 'failed' as const };
    setState(outcome);
    return outcome;
  }

  function cancel() {
    if (!pending.current) return;
    interrupt();
    setState({ status: 'cancelled' });
  }

  // Repeats the last request with the same cancellation and ownership checks.
  function retry() {
    if (!canRetry(state) || !lastInput.current) return;
    return start(lastInput.current);
  }

  return {
    state,
    start,
    cancel,
    retry,
    clearFeedback: () => setState({ status: 'idle' }),
  };
}

export function SaveRecipe({
  locale,
  run = runDemo,
  onSaved,
}: {
  locale: Locale;
  run?: Run;
  onSaved?: () => void;
}) {
  const copy = labels[locale].save;
  const { state, start, cancel, clearFeedback } = useRequest('save', run);
  const saving = state.status === 'pending';
  const invalidName = isFieldError(state);
  const view = matchRequest(state, views(locale, 'save'));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = new FormData(event.currentTarget).get('displayName');
    if (typeof input !== 'string') return;
    const outcome = await start(input);
    if (outcome?.status === 'success') onSaved?.();
  }

  return (
    <form
      data-effect-save=""
      style={{ display: 'grid', gap: '0.75rem', maxWidth: '28rem' }}
      onSubmit={submit}
    >
      <Field.Root name="displayName" invalid={invalidName}>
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
        <Field.Error match={invalidName}>
          {labels[locale].errors.ReservedName}
        </Field.Error>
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
      <Alert.Feedback message={view.message} variant={view.variant} />
    </form>
  );
}

export function SaveDialogRecipe({
  locale,
  run = runDemo,
}: {
  locale: Locale;
  run?: Run;
}) {
  const copy = labels[locale].save;
  const [session, setSession] = useState<object | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const currentSession = useRef<object | null>(null);

  function changeOpen(next: boolean) {
    currentSession.current = next ? {} : null;
    if (next) setAnnouncement('');
    setSession(currentSession.current);
  }

  function saved() {
    if (!session || currentSession.current !== session) return;
    setAnnouncement(copy.success);
    changeOpen(false);
  }

  return (
    <>
      <Dialog.Root open={session !== null} onOpenChange={changeOpen}>
        <Dialog.Trigger render={<Button />}>{copy.edit}</Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Backdrop />
          <Dialog.Popup>
            <Dialog.Title>{copy.edit}</Dialog.Title>
            {session && (
              <SaveRecipe locale={locale} run={run} onSaved={saved} />
            )}
            <Dialog.Close render={<Button variant="outline" />}>
              {copy.close}
            </Dialog.Close>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      <p role="status" data-effect-dialog-status="">
        {announcement}
      </p>
    </>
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
  const { state, start, cancel, retry } = useRequest('search', run);
  const view = matchRequest(state, views(locale, 'search'));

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
      <Button
        type="button"
        disabled={!canRetry(state)}
        focusableWhenDisabled
        onClick={() => void retry()}
      >
        {copy.retry}
      </Button>
      <Alert.Feedback message={view.message} variant={view.variant} />
      {view.cities.length > 0 && (
        <ul>
          {view.cities.map((city) => (
            <li key={city}>{city}</li>
          ))}
        </ul>
      )}
    </Stack>
  );
}
