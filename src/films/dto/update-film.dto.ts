import { PartialType } from '@nestjs/swagger';
import { CreateFilmDto } from './create-film.dto.js';

// skipNullProperties: false — поле можна пропустити, але не передати як null
export class UpdateFilmDto extends PartialType(CreateFilmDto, {
  skipNullProperties: false,
}) {}
