import { maximumQuestionLength } from '@bpaz/contracts';
import { type FormEvent, useState } from 'react';

import { useSiteText } from '../../shared/i18n/use-locale.ts';
import { LineIcon } from '../../shared/ui/LineIcon.tsx';

import styles from './AskField.module.css';

interface AskFieldProps {
  /** She is answering: what is written stays there until she finishes. */
  readonly isBusy: boolean;
  readonly onAsk: (question: string) => void;
  readonly onFocus?: () => void;
}

const shortestQuestion = 2;

export function AskField({ isBusy, onAsk, onFocus }: AskFieldProps) {
  const { jen } = useSiteText();
  const [question, setQuestion] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    const text = question.trim();
    if (text.length < shortestQuestion) return;
    setQuestion('');
    onAsk(text);
  }

  return (
    <search className={styles['search']}>
      <form className={styles['field']} onSubmit={submit}>
        <input
          name="question"
          value={question}
          maxLength={maximumQuestionLength}
          autoComplete="off"
          enterKeyHint="send"
          aria-label={jen.placeholder}
          placeholder={jen.placeholder}
          onFocus={onFocus}
          onChange={(event) => {
            setQuestion(event.target.value);
          }}
        />
        <button type="submit" disabled={isBusy} aria-label={jen.send}>
          <LineIcon name="arrow" />
        </button>
      </form>
    </search>
  );
}
