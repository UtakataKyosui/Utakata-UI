import { Alert, Button, Empty, Skeleton, Stack } from '@utakata-ui/react';
import { useRef, useState } from 'react';

// Deterministic stand-in for your list request: the first call fails, the second finds nothing.
function createRequest() {
  let attempts = 0;
  return async (includeArchived: boolean) => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    attempts += 1;
    if (attempts === 1) throw new Error('network');
    return includeArchived ? ['April sales', 'May sales'] : [];
  };
}

type State = 'idle' | 'loading' | 'failed' | string[];

export default function LoadingEmptyErrorExample() {
  const request = useRef(createRequest()).current;
  const [state, setState] = useState<State>('idle');
  const loading = state === 'loading';

  async function load(includeArchived = false) {
    if (loading) return;
    setState('loading');
    try {
      setState(await request(includeArchived));
    } catch {
      setState('failed');
    }
  }

  const status = loading
    ? 'Loading reports…'
    : Array.isArray(state)
      ? `${state.length} report(s) found.`
      : '';

  return (
    <Stack g="1rem">
      <Button
        disabled={loading}
        focusableWhenDisabled
        onClick={() => load()}
        style={{ justifySelf: 'start', alignSelf: 'start' }}
      >
        {state === 'failed' ? 'Try again' : 'Load reports'}
      </Button>
      <p role="status">{status}</p>
      <Alert.Feedback
        variant="destructive"
        message={
          state === 'failed'
            ? 'Reports could not be loaded. Check your connection and try again.'
            : null
        }
      />
      <div aria-busy={loading}>
        {loading ? (
          <Stack g="0.5rem">
            <Skeleton style={{ width: '12rem', height: '1rem' }} />
            <Skeleton style={{ width: '10rem', height: '1rem' }} />
          </Stack>
        ) : null}
        {Array.isArray(state) && state.length > 0 ? (
          <ul>
            {state.map((report) => (
              <li key={report}>{report}</li>
            ))}
          </ul>
        ) : null}
        {Array.isArray(state) && state.length === 0 ? (
          <Empty.Root>
            <Empty.Title level="3">No reports this month</Empty.Title>
            <Empty.Description>You can include past reports.</Empty.Description>
            <Empty.Actions>
              <Button variant="outline" onClick={() => load(true)}>
                Include past reports
              </Button>
            </Empty.Actions>
          </Empty.Root>
        ) : null}
      </div>
    </Stack>
  );
}
