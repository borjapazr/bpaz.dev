import { maximumQuestionLength } from '@bpaz/contracts';
import { type FormEvent, useRef } from 'react';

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
  // What is written is of the field, and not of React: it may be there before React is, and React would wipe it out
  const field = useRef<HTMLInputElement>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const text = field.current?.value.trim() ?? '';
    if (!field.current || text.length < shortestQuestion) return;
    field.current.value = '';
    onAsk(text);
  }

  return (
    <search className={styles['search']}>
      <form className={styles['field']} onSubmit={submit}>
        <input
          ref={field}
          name="question"
          maxLength={maximumQuestionLength}
          autoComplete="off"
          enterKeyHint="send"
          aria-label={jen.placeholder}
          placeholder={jen.placeholder}
          onFocus={onFocus}
        />
        <button type="submit" disabled={isBusy} aria-label={jen.send}>
          <LineIcon name="arrow" />
        </button>
      </form>
    </search>
  );
}
