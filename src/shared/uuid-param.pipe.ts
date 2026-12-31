import { HttpStatus, ParseUUIDPipe } from '@nestjs/common';

/**
 * Pipe для `:id` у маршрутах. Рядок, що не є UUID, не може належати жодному
 * запису, тому за контрактом API це 404, а не типовий для pipe 400.
 */
export const uuidParamPipe = new ParseUUIDPipe({
  errorHttpStatusCode: HttpStatus.NOT_FOUND,
});
