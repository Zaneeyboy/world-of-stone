/**
 * A field people never see. Spam bots tend to fill every box, so a form that comes back
 * with this one filled is dropped quietly by the server.
 */
export const HONEYPOT_NAME = 'wos_leave_blank';

export default function HoneypotField() {
  return (
    <div aria-hidden='true' style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
      <label>
        Leave this empty
        <input type='text' name={HONEYPOT_NAME} tabIndex={-1} autoComplete='off' defaultValue='' readOnly onFocus={(e) => e.currentTarget.removeAttribute('readOnly')} />
      </label>
    </div>
  );
}

/** Reads the hidden field from the form that was submitted. */
export function honeypotValue(form: HTMLFormElement | null): string {
  if (!form) return '';
  const value = new FormData(form).get(HONEYPOT_NAME);
  return typeof value === 'string' ? value : '';
}
