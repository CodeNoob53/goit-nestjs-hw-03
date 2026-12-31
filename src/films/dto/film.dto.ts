import { ApiProperty } from '@nestjs/swagger';
import { objectIdSchema, type WithId } from '../../shared/object-id.js';
import type { Film } from '../schemas/film.schema.js';

/** Фільм у відповіді API. */
export class FilmDto {
  @ApiProperty(objectIdSchema)
  id: string;

  @ApiProperty({ example: 'Тіні забутих предків' })
  title: string;

  @ApiProperty({ example: 97, description: 'Тривалість у хвилинах' })
  durationMinutes: number;

  @ApiProperty({ example: 1965 })
  releaseYear: number;

  static from(film: WithId<Film>): FilmDto {
    const dto = new FilmDto();
    dto.id = film._id.toString();
    dto.title = film.title;
    dto.durationMinutes = film.durationMinutes;
    dto.releaseYear = film.releaseYear;
    return dto;
  }
}
