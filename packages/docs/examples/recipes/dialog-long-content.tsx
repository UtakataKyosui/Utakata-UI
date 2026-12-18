import { Button, Dialog, ScrollArea, Stack } from '@utakata-ui/react';
import { useRef } from 'react';

const updates = [
  ['12月18日', '請求書を PDF で書き出せるようになりました。'],
  ['12月11日', 'チームの招待リンクに有効期限を設定できるようになりました。'],
  ['12月4日', '検索結果を更新日の新しい順に並べ替えられるようになりました。'],
  ['11月27日', '通知メールの配信時刻を選べるようになりました。'],
  ['11月20日', 'ダークテーマの配色を見直し、文字を読みやすくしました。'],
  ['11月13日', 'ファイルの添付上限を 25 MB に引き上げました。'],
  ['11月6日', 'キーボードだけで並べ替えができるようになりました。'],
  [
    '10月30日',
    'プロジェクトの複製で、設定もまとめて複製されるようにしました。',
  ],
] as const;

export default function DialogLongContentExample() {
  const body = useRef<HTMLElement>(null);

  return (
    <Dialog.Root>
      <Dialog.Trigger render={<Button variant="outline" />}>
        更新履歴を表示
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop />
        {/* 開いたら本文の先頭へフォーカスし、矢印キーでそのままスクロールできるようにします。 */}
        <Dialog.Popup initialFocus={body}>
          <Stack g="1rem">
            <Dialog.Title>更新履歴</Dialog.Title>
            <Dialog.Description>
              新しい順に表示しています。本文はスクロールできます。
            </Dialog.Description>
            {/* タイトルと閉じるボタンを残し、本文だけをスクロールさせます。 */}
            <ScrollArea
              ref={body}
              aria-label="更新履歴の本文"
              style={{ maxBlockSize: 'min(50vh, 16rem)' }}
            >
              <ul>
                {updates.map(([date, text]) => (
                  <li key={date}>
                    {date}: {text}
                  </li>
                ))}
              </ul>
            </ScrollArea>
            <Dialog.Close render={<Button />}>閉じる</Dialog.Close>
          </Stack>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
