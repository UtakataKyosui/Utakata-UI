import { Stack, TextareaField } from '@utakata-ui/react';
import { useState } from 'react';

export default function TextareaFieldExample() {
  const [message, setMessage] = useState('');
  const [checked, setChecked] = useState(false);
  // 入力欄を離れた後にだけ検証します。空文字列のときはエラーなしとして扱われます。
  const error =
    checked && message !== '' && message.trim().length < 10
      ? '10 文字以上で、ご用件がわかるように入力してください。'
      : '';
  return (
    <Stack style={{ gap: '1.5rem', maxWidth: '28rem' }}>
      <TextareaField
        label="お問い合わせ内容（必須）"
        name="message"
        rows={5}
        maxLength={500}
        required
        description="500 文字以内で入力してください。入力内容は送信・保存されません。"
        value={message}
        onValueChange={setMessage}
        onBlur={() => setChecked(true)}
        errorMessage={error}
      />
      <TextareaField label="備考（小）" name="note" size="sm" rows={2} />
      <TextareaField
        label="利用規約の要約（読み取り専用）"
        name="summary"
        readOnly
        defaultValue={
          '個人情報は目的の範囲内で利用します。\n詳しくは利用規約をご覧ください。'
        }
      />
      <TextareaField
        label="配送メモ（無効）"
        disabled
        defaultValue="置き配希望"
      />
    </Stack>
  );
}
