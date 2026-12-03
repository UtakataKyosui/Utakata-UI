/**
 * The state of an asynchronous request, such as a save or a search.
 * `rejected` carries an expected, typed failure the user can act on;
 * `failed` is an unexpected failure; `cancelled` is a request the app stopped.
 */
export type RequestState<A, E> =
  | { readonly status: 'idle' }
  | { readonly status: 'pending' }
  | { readonly status: 'success'; readonly value: A }
  | { readonly status: 'rejected'; readonly reason: E }
  | { readonly status: 'failed' }
  | { readonly status: 'cancelled' };

/** One view per request state. Omitting a state is a type error. */
export type RequestViews<A, E, R> = {
  readonly idle: () => R;
  readonly pending: () => R;
  readonly success: (value: A) => R;
  readonly rejected: (reason: E) => R;
  readonly failed: () => R;
  readonly cancelled: () => R;
};

/**
 * Selects the view for the current request state.
 *
 * Return data such as a message and variant, and render it into one
 * `Alert.Feedback` that stays mounted. Returning a different `Alert.Feedback`
 * for each state recreates its live region, and the update may not be
 * announced.
 */
export function matchRequest<A, E, R>(
  state: RequestState<A, E>,
  views: RequestViews<A, E, R>,
): R {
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
      const unknown: never = state;
      throw new TypeError(
        `Unknown request status: ${String((unknown as { status?: unknown }).status)}`,
      );
    }
  }
}
