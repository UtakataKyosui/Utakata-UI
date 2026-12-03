import { Cause, Context, Effect, Layer } from 'effect';

export type Operation = 'save' | 'search';
type DemoError = { readonly _tag: 'ReservedName' | 'SearchUnavailable' };

/**
 * How the UI offers recovery for each typed failure. `field` errors are
 * associated with the input; `retry` errors keep the input and offer a retry.
 * A new error tag fails typechecking until it is classified here.
 */
export const recovery = {
  ReservedName: 'field',
  SearchUnavailable: 'retry',
} as const satisfies Record<DemoError['_tag'], 'field' | 'retry'>;
export type Outcome =
  | { readonly status: 'success'; readonly value: readonly string[] }
  | { readonly status: 'rejected'; readonly reason: DemoError['_tag'] }
  | { readonly status: 'failed' }
  | { readonly status: 'cancelled' };

const Directory = Context.Service<{
  readonly execute: (
    operation: Operation,
    input: string,
  ) => Effect.Effect<readonly string[], DemoError>;
}>('EffectRecipes/Directory');

export function demoDirectory(
  wait: (input: string) => Effect.Effect<void> = (input) =>
    Effect.sleep(input === 'slow' ? 900 : 180),
) {
  const attempts = new Map<string, number>();
  return Layer.succeed(
    Directory,
    Directory.of({
      execute: (operation, input) =>
        Effect.gen(function* () {
          yield* wait(input);
          const attempt = (attempts.get(input) ?? 0) + 1;
          attempts.set(input, attempt);
          if (operation === 'save' && input.toLowerCase() === 'admin') {
            return yield* Effect.fail<DemoError>({ _tag: 'ReservedName' });
          }
          if (operation === 'search' && input.toLowerCase() === 'blocked') {
            return yield* Effect.fail<DemoError>({ _tag: 'SearchUnavailable' });
          }
          // Fails every other attempt so the retry path can be tried.
          if (
            operation === 'search' &&
            input.toLowerCase() === 'flaky' &&
            attempt % 2 === 1
          ) {
            return yield* Effect.fail<DemoError>({ _tag: 'SearchUnavailable' });
          }
          if (input.toLowerCase() === 'offline') {
            return yield* Effect.die(new Error('Simulated service defect'));
          }
          if (operation === 'save') return [];
          if (input === 'slow') return ['Oslo'];
          if (input.toLowerCase() === 'flaky') return ['Kyoto', 'Tokyo'];
          return ['Kyoto', 'Oslo', 'Seoul', 'Tokyo'].filter((city) =>
            city.toLowerCase().startsWith(input.toLowerCase()),
          );
        }),
    }),
  );
}

export function request(operation: Operation, input: string) {
  return Effect.gen(function* () {
    const directory = yield* Directory;
    return yield* directory.execute(operation, input);
  });
}

export type Run = (
  operation: Operation,
  input: string,
) => Effect.Effect<readonly string[], DemoError>;

export function runRequest(run: Run, operation: Operation, input: string) {
  return Effect.suspend(() => run(operation, input)).pipe(
    Effect.match({
      onSuccess: (value): Outcome => ({ status: 'success', value }),
      onFailure: (error): Outcome => ({
        status: 'rejected',
        reason: error._tag,
      }),
    }),
    Effect.catchCause((cause) =>
      Effect.succeed<Outcome>({
        status: Cause.hasInterruptsOnly(cause) ? 'cancelled' : 'failed',
      }),
    ),
  );
}

export type ViewState = Outcome | { readonly status: 'idle' | 'pending' };

/** What to show for each request state. Every state needs a view. */
export type Views<R> = {
  readonly idle: () => R;
  readonly pending: () => R;
  readonly success: (value: readonly string[]) => R;
  readonly rejected: (reason: DemoError['_tag']) => R;
  readonly failed: () => R;
  readonly cancelled: () => R;
};

/** Selects the view for the current state of a request. */
export function match<R>(state: ViewState, views: Views<R>): R {
  switch (state.status) {
    case 'idle':
      return views.idle();
    case 'pending':
      return views.pending();
    case 'success':
      return views.success(state.value);
    case 'rejected':
      return views.rejected(state.reason);
    case 'failed':
      return views.failed();
    case 'cancelled':
      return views.cancelled();
    default: {
      const unhandled: never = state;
      return unhandled;
    }
  }
}

/** True when repeating the same request may succeed. */
export function canRetry(state: ViewState) {
  return (
    state.status === 'failed' ||
    (state.status === 'rejected' && recovery[state.reason] === 'retry')
  );
}

/** True when the input itself must change before submitting again. */
export function isFieldError(state: ViewState) {
  return state.status === 'rejected' && recovery[state.reason] === 'field';
}

export const labels = {
  en: {
    save: {
      title: 'Save profile',
      edit: 'Edit profile',
      close: 'Close',
      label: 'Display name',
      hint: 'Try admin for a reserved name or offline for an unexpected failure.',
      submit: 'Save',
      cancel: 'Cancel save',
      pending: 'Saving profile…',
      success: 'Profile saved.',
      cancelled: 'Save cancelled.',
    },
    search: {
      title: 'Search cities',
      label: 'City name',
      hint: 'Try ky for Kyoto or blocked for a search failure. Try flaky to see a failure that succeeds when retried. Try slow followed by ky to see a newer search replace the first one.',
      cancel: 'Cancel search',
      retry: 'Retry search',
      pending: 'Searching…',
      success: (count: number) =>
        count === 1 ? '1 matching city.' : `${count} matching cities.`,
      cancelled: 'Search cancelled.',
    },
    errors: {
      ReservedName: 'That name is reserved. Enter a different name.',
      SearchUnavailable: 'Search unavailable. Change the query or retry.',
    },
    failed: 'Something went wrong. Try again.',
  },
  ja: {
    save: {
      title: 'プロフィールを保存',
      edit: 'プロフィールを編集',
      close: '閉じる',
      label: '表示名',
      hint: '予約済みの名前を試すには admin、予期しない障害を試すには offline と入力してください。',
      submit: '保存',
      cancel: '保存をキャンセル',
      pending: 'プロフィールを保存中…',
      success: 'プロフィールを保存しました。',
      cancelled: '保存をキャンセルしました。',
    },
    search: {
      title: '都市を検索',
      label: '都市名',
      hint: 'ky で Kyoto を検索できます。失敗を試すには blocked、再試行で成功する失敗を試すには flaky、検索の切り替えを試すには slow の直後に ky と入力してください。',
      cancel: '検索をキャンセル',
      retry: '検索を再試行',
      pending: '検索中…',
      success: (count: number) => `${count} 件の都市が見つかりました。`,
      cancelled: '検索をキャンセルしました。',
    },
    errors: {
      ReservedName: 'この名前は予約済みです。別の名前を入力してください。',
      SearchUnavailable:
        '検索できませんでした。検索語を変更するか、再試行してください。',
    },
    failed: '予期しない問題が発生しました。もう一度お試しください。',
  },
};

export type Locale = keyof typeof labels;

export type Display = {
  readonly message: string;
  readonly variant: 'default' | 'destructive';
  readonly cities: readonly string[];
};

/** Views that turn each request state into the text and results to render. */
export function views(locale: Locale, operation: Operation): Views<Display> {
  const copy = labels[locale];
  const show = (
    message: string,
    variant: Display['variant'] = 'default',
    cities: readonly string[] = [],
  ): Display => ({ message, variant, cities });
  return {
    idle: () => show(''),
    pending: () => show(copy[operation].pending),
    success: (value) =>
      operation === 'save'
        ? show(copy.save.success)
        : show(copy.search.success(value.length), 'default', value),
    rejected: (reason) => show(copy.errors[reason], 'destructive'),
    failed: () => show(copy.failed, 'destructive'),
    cancelled: () => show(copy[operation].cancelled),
  };
}
