import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsISO8601, IsPositive, IsUUID, Max } from 'class-validator';
import { MAX_INTEGER } from '../../shared/database.js';

export class CreateShowingDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  filmId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  hallId: string;

  @ApiProperty({
    example: '2030-05-20T18:30:00.000Z',
    description: 'Момент у майбутньому, ISO 8601. Без зміщення — UTC',
  })
  @IsISO8601({ strict: true, strictSeparator: true })
  startsAt: string;

  @ApiProperty({
    example: 12500,
    type: 'integer',
    minimum: 1,
    maximum: MAX_INTEGER,
    description: 'Ціна квитка в копійках',
  })
  @IsInt()
  @IsPositive()
  @Max(MAX_INTEGER)
  price: number;
}
