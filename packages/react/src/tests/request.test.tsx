import { describe, expect, it } from 'vitest';
import {
  matchRequest,
  type RequestState,
  type RequestViews,
} from '../index.js';

const views: RequestViews<number, 'Conflict', string> = {
  idle: () => 'idle',
  pending: () => 'pending',
  success: (value) => `success:${value}`,
  rejected: (reason) => `rejected:${reason}`,
  failed: () => 'failed',
  cancelled: () => 'cancelled',
};

describe('matchRequest', () => {
  it.each<[RequestState<number, 'Conflict'>, string]>([
    [{ status: 'idle' }, 'idle'],
    [{ status: 'pending' }, 'pending'],
    [{ status: 'success', value: 3 }, 'success:3'],
    [{ status: 'rejected', reason: 'Conflict' }, 'rejected:Conflict'],
    [{ status: 'failed' }, 'failed'],
    [{ status: 'cancelled' }, 'cancelled'],
  ])('selects the view for %o', (state, expected) => {
    expect(matchRequest(state, views)).toBe(expected);
  });

  it('rejects an unknown status from untyped callers', () => {
    const state = { status: 'done' } as unknown as RequestState<
      number,
      'Conflict'
    >;
    expect(() => matchRequest(state, views)).toThrow(
      'Unknown request status: done',
    );
  });
});
