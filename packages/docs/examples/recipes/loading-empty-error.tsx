import { Alert, Button, Empty, Skeleton, Stack } from '@utakata-ui/react';
import { useRef, useState } from 'react';

// 一覧を取得するリクエストの代わり。1 回目は失敗し、2 回目は 0 件を返します。
function createRequest() {
  let attempts = 0;
  return async (includeArchived: boolean) => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    attempts += 1;
    if (attempts === 1) throw new Error('network');
    return includeArchived ? ['4 月の売上', '5 月の売上'] : [];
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
    ? 'レポートを読み込んでいます…'
    : Array.isArray(state)
      ? `レポートは ${state.length} 件です。`
      : '';

  return (
    <Stack g="1rem">
      <Button
        disabled={loading}
        focusableWhenDisabled
        onClick={() => load()}
        style={{ justifySelf: 'start', alignSelf: 'start' }}
      >
        {state === 'failed' ? 'もう一度読み込む' : 'レポートを読み込む'}
      </Button>
      <p role="status">{status}</p>
      <Alert.Feedback
        variant="destructive"
        message={
          state === 'failed'
            ? 'レポートを読み込めませんでした。通信を確認し、もう一度読み込んでください。'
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
            <Empty.Title level="3">今月のレポートはありません</Empty.Title>
            <Empty.Description>
              過去のレポートも含めて探せます。
            </Empty.Description>
            <Empty.Actions>
              <Button variant="outline" onClick={() => load(true)}>
                過去のレポートも含める
              </Button>
            </Empty.Actions>
          </Empty.Root>
        ) : null}
      </div>
    </Stack>
  );
}
