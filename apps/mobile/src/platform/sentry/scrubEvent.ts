interface Frame {
  readonly filename?: string | undefined;
  readonly function?: string | undefined;
  readonly lineno?: number | undefined;
  readonly colno?: number | undefined;
  readonly in_app?: boolean | undefined;
}

interface Exception {
  readonly type?: string | undefined;
  readonly stacktrace?: { readonly frames?: readonly Frame[] | undefined } | undefined;
}

/** The part of a Sentry event that may leave the phone. */
export interface SafeEvent {
  readonly event_id?: string | undefined;
  readonly timestamp?: number | undefined;
  readonly platform?: string | undefined;
  readonly level?: string | undefined;
  readonly release?: string | undefined;
  readonly dist?: string | undefined;
  readonly environment?: string | undefined;
  readonly exception?: { readonly values?: readonly Exception[] | undefined } | undefined;
}

const PLAIN_FIELDS = [
  'event_id',
  'timestamp',
  'platform',
  'level',
  'release',
  'dist',
  'environment',
] as const;

// Names of functions and files come from the code; an address could carry anything after "?".
const withoutQuery = (filename: string) => filename.replace(/[?#].*$/s, '');
// A class name. Whatever else ends up in the name of an error stays here.
const CLASS_NAME = /^[A-Za-z_$][\w$]{0,79}$/;

const safeFrame = (frame: Frame): Frame => ({
  filename: withoutQuery(frame.filename ?? ''),
  function: frame.function,
  lineno: frame.lineno,
  colno: frame.colno,
  in_app: frame.in_app,
});

/** The message is left out: database errors quote the values that were being written. */
const safeException = ({ type = '', stacktrace }: Exception): Exception => ({
  type: CLASS_NAME.test(type) ? type : 'Error',
  stacktrace: { frames: (stacktrace?.frames ?? []).map(safeFrame) },
});

/** Built from a list of what is allowed, so a field added by a new SDK cannot slip through. */
export function scrubEvent(event: SafeEvent): SafeEvent {
  const plain = Object.fromEntries(
    PLAIN_FIELDS.flatMap((field) => (event[field] === undefined ? [] : [[field, event[field]]])),
  );
  return { ...plain, exception: { values: (event.exception?.values ?? []).map(safeException) } };
}
