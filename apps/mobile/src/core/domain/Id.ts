declare const entity: unique symbol;

/** A string identifier the compiler will not let you pass for a different entity. */
export type Id<Entity extends string> = string & { readonly [entity]: Entity };

export function createId<Entity extends string>(raw: string): Id<Entity> {
  if (raw.trim() === '') throw new Error('Identifier must not be empty');
  return raw as Id<Entity>;
}
