import { QueryFailedError } from 'typeorm';

/** Найбільше значення колонки integer у PostgreSQL. */
export const MAX_INTEGER = 2_147_483_647;

export const UNIQUE_VIOLATION = '23505';
export const FOREIGN_KEY_VIOLATION = '23503';

/** Чи відхилила база запит саме з цим кодом помилки PostgreSQL. */
export const isDatabaseError = (error: unknown, code: string): boolean =>
  error instanceof QueryFailedError &&
  (error.driverError as { code?: string }).code === code;
