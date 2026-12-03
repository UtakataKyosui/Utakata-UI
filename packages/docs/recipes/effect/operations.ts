import { Cause, Context, Effect, Exit, Layer } from 'effect';

export type Operation = 'save' | 'search';
export type Outcome = {
  readonly status: 'success' | 'rejected' | 'failed' | 'cancelled';
  readonly cities: readonly string[];
};

type DemoError = { readonly _tag: 'ReservedName' | 'SearchUnavailable' };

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
  return Layer.succeed(
    Directory,
    Directory.of({
      execute: (operation, input) =>
        Effect.gen(function* () {
          yield* wait(input);
          if (operation === 'save' && input.toLowerCase() === 'admin') {
            return yield* Effect.fail<DemoError>({ _tag: 'ReservedName' });
          }
          if (operation === 'search' && input.toLowerCase() === 'blocked') {
            return yield* Effect.fail<DemoError>({ _tag: 'SearchUnavailable' });
          }
          if (input.toLowerCase() === 'offline') {
            return yield* Effect.die(new Error('Simulated service defect'));
          }
          if (operation === 'save') return [];
          if (input === 'slow') return ['Oslo'];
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
    const exit = yield* Effect.exit(directory.execute(operation, input));
    if (Exit.isSuccess(exit)) {
      return { status: 'success', cities: exit.value } satisfies Outcome;
    }
    if (Cause.hasInterruptsOnly(exit.cause)) {
      return { status: 'cancelled', cities: [] } satisfies Outcome;
    }
    const expected = exit.cause.reasons.every(Cause.isFailReason);
    return {
      status: expected ? 'rejected' : 'failed',
      cities: [],
    } satisfies Outcome;
  });
}

export type Run = (
  operation: Operation,
  input: string,
) => Effect.Effect<Outcome>;

export type ViewState = {
  readonly status: 'idle' | 'pending' | Outcome['status'];
  readonly cities: readonly string[];
};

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
      rejected: 'That name is reserved. Enter a different name.',
      cancelled: 'Save cancelled.',
    },
    search: {
      title: 'Search cities',
      label: 'City name',
      hint: 'Try ky for Kyoto or blocked for a search failure. Try slow followed by ky to see a newer search replace the first one.',
      cancel: 'Cancel search',
      pending: 'Searching…',
      success: (count: number) =>
        count === 1 ? '1 matching city.' : `${count} matching cities.`,
      rejected: 'Search unavailable. Change the query or try again.',
      cancelled: 'Search cancelled.',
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
      rejected: 'この名前は予約済みです。別の名前を入力してください。',
      cancelled: '保存をキャンセルしました。',
    },
    search: {
      title: '都市を検索',
      label: '都市名',
      hint: 'ky で Kyoto を検索できます。失敗を試すには blocked、検索の切り替えを試すには slow の直後に ky と入力してください。',
      cancel: '検索をキャンセル',
      pending: '検索中…',
      success: (count: number) => `${count} 件の都市が見つかりました。`,
      rejected:
        '検索できませんでした。検索語を変更するか、もう一度お試しください。',
      cancelled: '検索をキャンセルしました。',
    },
    failed: '予期しない問題が発生しました。もう一度お試しください。',
  },
};

export type Locale = keyof typeof labels;

export function statusText(
  locale: Locale,
  operation: Operation,
  state: ViewState,
) {
  const copy = labels[locale];
  switch (state.status) {
    case 'idle':
      return '';
    case 'success':
      return operation === 'save'
        ? copy.save.success
        : copy.search.success(state.cities.length);
    case 'failed':
      return copy.failed;
    default:
      return copy[operation][state.status];
  }
}
