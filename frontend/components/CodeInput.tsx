import type { Ref } from 'react';

const LENGTH = 6;

type Props = { ref: Ref<HTMLInputElement>; value: string; onChange: (value: string) => void };

// Six boxes drawn under one invisible input, so pasting, deleting and the phone's code suggestion work as usual.
export function CodeInput({ ref, value, onChange }: Props) {
  return (
    <div className="code">
      <input
        ref={ref}
        id="code"
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, LENGTH))}
        onSelect={(event) => {
          // The boxes fill from the left, so typing always continues at the end.
          const { selectionStart, selectionEnd, value: text } = event.currentTarget;
          if (selectionStart === selectionEnd && selectionEnd !== text.length) event.currentTarget.setSelectionRange(text.length, text.length);
        }}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        title="6 ციფრი"
        required
      />
      {Array.from({ length: LENGTH }, (_, i) => (
        <span key={i} aria-hidden="true" className={i === Math.min(value.length, LENGTH - 1) ? 'code-box code-next' : 'code-box'}>{value[i]}</span>
      ))}
    </div>
  );
}
