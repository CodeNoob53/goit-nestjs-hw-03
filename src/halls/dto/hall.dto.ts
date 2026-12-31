import { ApiProperty } from '@nestjs/swagger';
import { objectIdSchema, type WithId } from '../../shared/object-id.js';
import type { Hall } from '../schemas/hall.schema.js';

/** Зал у відповіді API. */
export class HallDto {
  @ApiProperty(objectIdSchema)
  id: string;

  @ApiProperty({ example: 'Червона зала' })
  name: string;

  @ApiProperty({ example: 3, description: 'Кількість рядів' })
  rows: number;

  @ApiProperty({ example: 5, description: 'Кількість місць у ряду' })
  seatsPerRow: number;

  static from(hall: WithId<Hall>): HallDto {
    const dto = new HallDto();
    dto.id = hall._id.toString();
    dto.name = hall.name;
    dto.rows = hall.rows;
    dto.seatsPerRow = hall.seatsPerRow;
    return dto;
  }
}
