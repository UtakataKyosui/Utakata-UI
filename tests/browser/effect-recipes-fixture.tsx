import { Effect } from 'effect';
import { TestClock } from 'effect/testing';
import { BrowserHost } from 'effect/ui/html';
import { ssr } from 'effect/ui/html/testing';
import { TestHost } from 'effect/ui/testing';
import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import {
  demoDirectory,
  type Operation,
  type Run,
  request,
} from '../../packages/docs/recipes/effect/operations.js';
import {
  SaveRecipe,
  SearchRecipe,
} from '../../packages/docs/recipes/effect/recipes.js';
import { Button, Dialog } from '../../packages/react/src/index.js';
import { htmlRecipe } from './effect-html-fixture.js';

function HtmlRecipe({
  operation,
  run,
  id,
}: {
  operation: Operation;
  run: Run;
  id: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const boundary = host.current;
    if (!boundary) return;

    // Each mount owns its own DOM subtree, including during StrictMode replay.
    const container = document.createElement('div');
    boundary.append(container);
    const controller = new AbortController();
    const lifetime = BrowserHost.mountEffect(
      htmlRecipe(operation, run, id),
      {},
      container,
    ).pipe(Effect.andThen(Effect.never), Effect.scoped);
    void Effect.runPromiseExit(lifetime, { signal: controller.signal });
    return () => {
      controller.abort();
      container.remove();
    };
  }, [id, operation, run]);

  return <div ref={host} />;
}

async function verifyHydration(run: Run) {
  const container = document.createElement('div');
  const view = <SaveRecipe locale="en" run={run} />;
  container.innerHTML = renderToString(view);
  const originalForm = container.querySelector('form');
  let root: ReturnType<typeof hydrateRoot> | undefined;
  try {
    await new Promise<void>((resolve, reject) => {
      root = hydrateRoot(
        container,
        <HydratedSave run={run} ready={resolve} />,
        {
          onRecoverableError: reject,
        },
      );
    });
    if (!originalForm || container.querySelector('form') !== originalForm) {
      throw new Error('React replaced the server form');
    }
    const adopted = await Effect.runPromise(
      Effect.gen(function* () {
        const save = yield* ssr(htmlRecipe('save', run, 'server-save'), {});
        const search = yield* ssr(
          htmlRecipe('search', run, 'server-search'),
          {},
        );
        return (
          save.adopted.includes('/SaveProfile') &&
          search.adopted.includes('/SearchCities')
        );
      }).pipe(
        Effect.scoped,
        Effect.provide(TestHost.layer()),
        Effect.provide(TestClock.layer()),
      ),
    );
    return adopted
      ? 'React and Effect HTML adopted'
      : 'Effect HTML did not adopt';
  } finally {
    root?.unmount();
  }
}

function HydratedSave({ run, ready }: { run: Run; ready: () => void }) {
  useEffect(() => ready(), [ready]);
  return <SaveRecipe locale="en" run={run} />;
}

function LifecycleProbe({ mounted }: { mounted: () => void }) {
  useEffect(() => mounted(), [mounted]);
  return null;
}

type Metrics = { started: number; active: number; responses: string[] };

export function EffectRecipesFixture({ runtime }: { runtime: string }) {
  const saveId = useId();
  const searchId = useId();
  const dialogId = useId();
  const slowResponses = useRef<Array<() => void>>([]);
  const [metrics, setMetrics] = useState<Metrics>({
    started: 0,
    active: 0,
    responses: [],
  });
  const [generation, setGeneration] = useState(0);
  const [mounts, setMounts] = useState(0);
  const recordMount = useCallback(() => setMounts((value) => value + 1), []);
  const [hydration, setHydration] = useState('');
  const hydrationCheck = useRef<Promise<string> | null>(null);
  const [run] = useState((): Run => {
    // Keep the slow transport response pending until the test releases it.
    // An interrupted fiber can finish before the transport does.
    const directory = demoDirectory((input) =>
      Effect.promise(
        () =>
          new Promise<void>((resolve) => {
            const deliver = () => {
              setMetrics((m) => ({ ...m, responses: [...m.responses, input] }));
              resolve();
            };
            if (input === 'slow') slowResponses.current.push(deliver);
            else deliver();
          }),
      ),
    );
    return (operation, value) =>
      Effect.sync(() =>
        setMetrics((m) => ({
          ...m,
          started: m.started + 1,
          active: m.active + 1,
        })),
      ).pipe(
        Effect.andThen(
          request(operation, value).pipe(Effect.provide(directory)),
        ),
        Effect.ensuring(
          Effect.sync(() =>
            setMetrics((m) => ({ ...m, active: m.active - 1 })),
          ),
        ),
      );
  });

  useEffect(() => {
    if (runtime !== 'html') return;
    let current = true;
    hydrationCheck.current ??= verifyHydration(run);
    void hydrationCheck.current.then(
      (result) => {
        if (current) setHydration(result);
      },
      (error: unknown) => {
        if (current) setHydration(String(error));
      },
    );
    return () => {
      current = false;
    };
  }, [run, runtime]);

  const official = runtime === 'html';
  return (
    <main>
      <h1>Effect recipes</h1>
      <Button onClick={() => setGeneration((value) => value + 1)}>
        Remount recipes
      </Button>
      <Button
        onClick={() => {
          for (const deliver of slowResponses.current.splice(0)) deliver();
        }}
      >
        Deliver slow responses
      </Button>
      <dl>
        <dt>Started operations</dt>
        <dd data-testid="started">{metrics.started}</dd>
        <dt>Active operations</dt>
        <dd data-testid="active">{metrics.active}</dd>
        <dt>Transport responses</dt>
        <dd data-testid="responses">{metrics.responses.join(', ')}</dd>
        <dt>Hydration result</dt>
        <dd data-testid="hydration">{hydration}</dd>
        <dt>Effect setups</dt>
        <dd data-testid="mounts">{mounts}</dd>
      </dl>
      <Fragment key={generation}>
        <LifecycleProbe mounted={recordMount} />
        <section aria-labelledby={saveId}>
          <h2 id={saveId}>Save profile</h2>
          {official ? (
            <HtmlRecipe operation="save" id={`${saveId}-name`} run={run} />
          ) : (
            <SaveRecipe locale="en" run={run} />
          )}
        </section>
        <section aria-labelledby={searchId}>
          <h2 id={searchId}>Search cities</h2>
          {official ? (
            <HtmlRecipe operation="search" id={`${searchId}-name`} run={run} />
          ) : (
            <SearchRecipe locale="en" run={run} />
          )}
        </section>
        <Dialog.Root>
          <Dialog.Trigger render={<Button />}>Edit profile</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Backdrop />
            <Dialog.Popup>
              <Dialog.Title>Edit profile</Dialog.Title>
              {official ? (
                <HtmlRecipe operation="save" id={dialogId} run={run} />
              ) : (
                <SaveRecipe locale="en" run={run} />
              )}
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      </Fragment>
    </main>
  );
}
