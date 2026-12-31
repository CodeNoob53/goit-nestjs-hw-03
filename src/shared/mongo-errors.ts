const DUPLICATE_KEY = 11000;

/** Чи відхилила база запис через унікальний індекс. */
export const isDuplicateKeyError = (error: unknown): boolean =>
  error instanceof Error && 'code' in error && error.code === DUPLICATE_KEY;
