import { ApiProperty } from '@nestjs/swagger';
import { objectIdSchema, type WithId } from '../../shared/object-id.js';
import type { Showing } from '../schemas/showing.schema.js';

/** Щойно створений сеанс: без масивів seats і bookings. */
export class ShowingDto {
  @ApiProperty(objectIdSchema)
  id: string;

  @ApiProperty(objectIdSchema)
  filmId: string;

  @ApiProperty(objectIdSchema)
  hallId: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2030-05-20T18:30:00.000Z',
    description: 'Час початку, ISO 8601 в UTC',
  })
  startsAt: Date;

  @ApiProperty({ example: 12500, description: 'Ціна квитка в копійках' })
  price: number;

  static from(showing: WithId<Showing>): ShowingDto {
    const dto = new ShowingDto();
    dto.id = showing._id.toString();
    dto.filmId = showing.film.toString();
    dto.hallId = showing.hall.toString();
    dto.startsAt = showing.startsAt;
    dto.price = showing.price;
    return dto;
  }
}
