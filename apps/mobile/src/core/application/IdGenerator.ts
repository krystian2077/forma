/** Ids are made on the phone, so records can be created without a connection. */
export interface IdGenerator {
  next(): string;
}
