import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsISO8601, IsMongoId, IsPositive, Max } from 'class-validator';
import { MAX_INTEGER } from '../../shared/integer.js';
import { OBJECT_ID_FORMAT, objectIdSchema } from '../../shared/object-id.js';

export class CreateShowingDto {
  @ApiProperty(objectIdSchema)
  @IsMongoId({ message: `$property ${OBJECT_ID_FORMAT}` })
  filmId: string;

  @ApiProperty(objectIdSchema)
  @IsMongoId({ message: `$property ${OBJECT_ID_FORMAT}` })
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
