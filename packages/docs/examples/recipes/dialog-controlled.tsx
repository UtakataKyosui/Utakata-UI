import { Button, Dialog, Flex, Stack } from '@utakata-ui/react';
import { useState } from 'react';

type Member = { id: string; name: string; role: string; email: string };

const members: Member[] = [
  { id: 'aoi', name: '青井 さくら', role: '編集者', email: 'aoi@example.com' },
  { id: 'kudo', name: '工藤 蓮', role: '閲覧者', email: 'kudo@example.com' },
];

export default function DialogControlledExample() {
  const [open, setOpen] = useState(false);
  const [member, setMember] = useState<Member | null>(null);

  return (
    <>
      <ul>
        {members.map((item) => (
          <li key={item.id}>
            <Flex g="0.75rem" ai="center" fxw="wrap">
              {item.name}
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setMember(item);
                  setOpen(true);
                }}
              >
                {item.name}さんの詳細
              </Button>
            </Flex>
          </li>
        ))}
      </ul>
      {/* 1 つのダイアログを、アプリの状態（open と選択中のメンバー）から開閉します。 */}
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop />
          <Dialog.Popup>
            <Stack g="1rem">
              <Dialog.Title>{member?.name}さん</Dialog.Title>
              <Dialog.Description>
                権限: {member?.role}／メール: {member?.email}
              </Dialog.Description>
              <Dialog.Close render={<Button />}>閉じる</Dialog.Close>
            </Stack>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
