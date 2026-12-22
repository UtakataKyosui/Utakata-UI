import {
  Button,
  Dialog,
  Field,
  Flex,
  IconButton,
  Stack,
} from '@utakata-ui/react';
import { type SyntheticEvent, useId, useState } from 'react';
import { candidateControls } from './v2-candidate-controls.js';
import './v2-reference.css';

const currentControls = { Button, IconButton, Control: Field.Control };

// App-owned component that models the label and DOM contract of a preference widget.
function PreferenceCheckbox() {
  return (
    <label>
      <input type="checkbox" name="digest" /> 週次の要約を受け取る
    </label>
  );
}

function Settings({
  searchHeading,
  candidate,
}: {
  searchHeading: string;
  candidate: boolean;
}) {
  const { Button: Action, Control } = candidate
    ? candidateControls
    : currentControls;
  const heading = useId();
  const [name, setName] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [message, setMessage] = useState('');

  function save(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const valid = name.trim().length >= 2;
    setInvalid(!valid);
    setMessage(valid ? '設定を保存しました。' : '');
  }

  return (
    <section
      lang="ja"
      aria-labelledby={heading}
      data-candidate-scope={candidate ? '' : undefined}
    >
      <h2 id={heading}>ワークスペースの設定</h2>
      <form {...{ onSubmit: save }}>
        <Stack g="1rem">
          <Field.Root invalid={invalid}>
            <Field.Label>表示名</Field.Label>
            <Control
              name="displayName"
              value={name}
              onValueChange={(value) => {
                setName(value);
                setInvalid(false);
                setMessage('');
              }}
            />
            <Field.Description>
              チームメンバーに表示される名前です。
            </Field.Description>
            <Field.Error match={invalid}>
              表示名を2文字以上で入力してください。
            </Field.Error>
          </Field.Root>
          <fieldset>
            <legend>通知設定</legend>
            <PreferenceCheckbox />
          </fieldset>
          <Flex g="0.5rem" fxw="wrap">
            <Action type="submit">設定を保存</Action>
            <a className="v2-reference-link" href={`#${searchHeading}`}>
              メンバーの編集へ移動
            </a>
          </Flex>
          <output>{message}</output>
        </Stack>
      </form>
    </section>
  );
}

const initialMembers = ['Akari', 'Itsuki', 'Koharu'];

function SearchAndEdit({
  heading,
  candidate,
}: {
  heading: string;
  candidate: boolean;
}) {
  const {
    Button: Action,
    IconButton: IconAction,
    Control,
  } = candidate ? candidateControls : currentControls;
  const [members, setMembers] = useState(initialMembers);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<number>();
  const [draft, setDraft] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [message, setMessage] = useState('');
  const normalized = query.trim().toLowerCase();
  const matching = members
    .map((name, index) => ({ name, index }))
    .filter(
      ({ name, index }) =>
        name.toLowerCase().includes(normalized) || index === editing,
    );

  function save(event: SyntheticEvent<HTMLFormElement>, index: number) {
    event.preventDefault();
    const name = draft.trim();
    if (name.length < 2) {
      setInvalid(true);
      return;
    }
    setMembers((previous) =>
      previous.map((current, item) => (item === index ? name : current)),
    );
    setQuery('');
    setEditing(undefined);
    setMessage(`${name} を保存しました。`);
  }

  return (
    <section
      lang="ja"
      aria-labelledby={heading}
      data-candidate-scope={candidate ? '' : undefined}
    >
      <h2 id={heading}>メンバーの検索と編集</h2>
      <Stack g="1rem">
        <Field.Root>
          <Field.Label>メンバー名で検索</Field.Label>
          <Control value={query} onValueChange={setQuery} />
        </Field.Root>
        {matching.length ? (
          <ul className="v2-reference-members">
            {matching.map(({ name, index }) => (
              <li
                className="v2-reference-member"
                data-candidate-row={candidate ? '' : undefined}
                key={index}
              >
                <span>{name}</span>
                <Dialog.Root
                  open={editing === index}
                  onOpenChange={(open) => {
                    setEditing(open ? index : undefined);
                    if (open) {
                      setDraft(name);
                      setInvalid(false);
                      setMessage('');
                    }
                  }}
                >
                  <Dialog.Trigger
                    render={
                      <IconAction
                        icon={
                          <svg
                            viewBox="0 0 24 24"
                            width="16"
                            height="16"
                            fill="currentColor"
                            aria-hidden="true"
                          >
                            <path d="M3 17.25V21h3.75L17.8 9.95l-3.75-3.75L3 17.25zm16-8.5 1.7-1.7a1 1 0 0 0 0-1.4l-2.35-2.35a1 1 0 0 0-1.4 0l-1.7 1.7L19 8.75z" />
                          </svg>
                        }
                        label={`${name} を編集`}
                      />
                    }
                  />
                  <Dialog.Portal>
                    <Dialog.Backdrop />
                    <Dialog.Popup className="v2-reference-popup" lang="ja">
                      <Dialog.Title>メンバー名を編集</Dialog.Title>
                      <Dialog.Description>
                        変更は一覧に反映されます。
                      </Dialog.Description>
                      <form
                        {...{
                          onSubmit: (event: SyntheticEvent<HTMLFormElement>) =>
                            save(event, index),
                        }}
                      >
                        <Stack g="1rem">
                          <Field.Root invalid={invalid}>
                            <Field.Label>メンバー名</Field.Label>
                            <Control
                              value={draft}
                              onValueChange={(value) => {
                                setDraft(value);
                                setInvalid(false);
                              }}
                            />
                            <Field.Error match={invalid}>
                              名前を2文字以上で入力してください。
                            </Field.Error>
                          </Field.Root>
                          <Flex g="0.5rem" fxw="wrap">
                            <Dialog.Close render={<Action variant="outline" />}>
                              取消
                            </Dialog.Close>
                            <Action type="submit">変更を保存</Action>
                          </Flex>
                        </Stack>
                      </form>
                    </Dialog.Popup>
                  </Dialog.Portal>
                </Dialog.Root>
              </li>
            ))}
          </ul>
        ) : (
          <p>一致するメンバーはいません。</p>
        )}
        <output>{message}</output>
      </Stack>
    </section>
  );
}

export function V2ReferenceFixture({
  candidate = false,
}: {
  candidate?: boolean;
}) {
  const searchHeading = useId();
  return (
    <main lang="ja" className="v2-reference">
      <h1>現行 API の比較用画面</h1>
      <Stack g="1.5rem">
        <Settings searchHeading={searchHeading} candidate={candidate} />
        <SearchAndEdit heading={searchHeading} candidate={candidate} />
      </Stack>
    </main>
  );
}
