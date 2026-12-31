import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsPositive, IsString, Max } from 'class-validator';
import { Trim } from '../../shared/trim.decorator.js';

// Місця й бронювання лежать у документі сеансу, а він не може перевищити 16 МБ
const MAX_HALL_SIDE = 100;

export class CreateHallDto {
  @ApiProperty({
    example: 'Червона зала',
    description: 'Унікальна серед усіх залів',
  })
  @Trim()
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    example: 3,
    type: 'integer',
    minimum: 1,
    maximum: MAX_HALL_SIDE,
  })
  @IsInt()
  @IsPositive()
  @Max(MAX_HALL_SIDE)
  rows: number;

  @ApiProperty({
    example: 5,
    type: 'integer',
    minimum: 1,
    maximum: MAX_HALL_SIDE,
  })
  @IsInt()
  @IsPositive()
  @Max(MAX_HALL_SIDE)
  seatsPerRow: number;
}
