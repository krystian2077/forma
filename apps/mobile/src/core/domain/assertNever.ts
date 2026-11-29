/** Makes a switch over a union exhaustive: adding a variant breaks the build. */
export function assertNever(value: never): never {
  throw new Error(`Unhandled variant: ${JSON.stringify(value)}`);
}
