import { Cause, Context, Effect, Exit } from 'effect';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Button, Field } from '../../packages/react/src/index.js';

const nameTakenMessage = 'That name is reserved. Enter a different name.';

type NameTaken = { readonly _tag: 'NameTaken' };

const ProfileStore = Context.Service<{
  readonly save: (name: string) => Effect.Effect<void, NameTaken>;
}>('EffectFormFixture/ProfileStore');

const saveProfile = Effect.fn('Profile.save')(function* (name: string) {
  const store = yield* ProfileStore;
  yield* store.save(name);
});

const demoStore = ProfileStore.of({
  save: Effect.fn('DemoProfileStore.save')(function* (name: string) {
    yield* Effect.sleep('750 millis');
    if (name.toLowerCase() === 'admin') {
      return yield* Effect.fail<NameTaken>({ _tag: 'NameTaken' });
    }
    if (name.toLowerCase() === 'offline') {
      return yield* Effect.die(new Error('Simulated unexpected failure'));
    }
  }),
});

const feedback = {
  idle: '',
  saving: 'Saving profile…',
  saved: 'Profile saved.',
  taken: 'Profile could not be saved. Check the display name.',
  failed: 'Something went wrong. Try saving again.',
  cancelled: 'Save cancelled.',
};

export function EffectFormFixture() {
  const [state, setState] = useState<keyof typeof feedback>('idle');
  const pending = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      const request = pending.current;
      pending.current = null;
      request?.abort();
    },
    [],
  );

  async function save(name: string, request: AbortController) {
    const program = saveProfile(name).pipe(
      Effect.provideService(ProfileStore, demoStore),
    );
    const exit = await Effect.runPromiseExit(program, {
      signal: request.signal,
    });

    // A cancelled request may settle after the next submission has started.
    if (pending.current !== request) return;
    pending.current = null;

    if (Exit.isSuccess(exit)) {
      setState('saved');
    } else if (Cause.hasInterruptsOnly(exit.cause)) {
      setState('cancelled');
    } else if (
      exit.cause.reasons.length > 0 &&
      exit.cause.reasons.every(Cause.isFailReason)
    ) {
      setState('taken');
    } else {
      setState('failed');
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;

    const name = new FormData(event.currentTarget).get('displayName');
    if (typeof name !== 'string') return;

    const request = new AbortController();
    pending.current = request;
    setState('saving');
    void save(name, request);
  }

  function handleCancel() {
    const request = pending.current;
    if (!request) return;
    pending.current = null;
    request.abort();
    setState('cancelled');
  }

  const saving = state === 'saving';

  return (
    <main>
      <h1>Profile settings</h1>
      <form data-effect-profile-form="" onSubmit={handleSubmit}>
        <Field.Root name="displayName" invalid={state === 'taken'}>
          <Field.Label>Display name</Field.Label>
          <Field.Control
            required
            pattern={'.*\\S.*'}
            readOnly={saving}
            onChange={() => {
              if (state === 'taken') setState('idle');
            }}
          />
          <Field.Description>
            Enter a name with at least one non-space character. Try admin for a
            reserved name or offline for an unexpected failure.
          </Field.Description>
          {state === 'taken' && (
            <Field.Error match>{nameTakenMessage}</Field.Error>
          )}
        </Field.Root>
        <Button type="submit" disabled={saving} focusableWhenDisabled>
          Save
        </Button>
        <Button
          type="button"
          disabled={!saving}
          focusableWhenDisabled
          onClick={handleCancel}
        >
          Cancel save
        </Button>
        <p role="status">{feedback[state]}</p>
      </form>
    </main>
  );
}
