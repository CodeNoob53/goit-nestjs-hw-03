import { Transform } from 'class-transformer';

/** Обрізає пробіли по краях рядка; значення інших типів лишає валідаторам. */
export const Trim = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );
