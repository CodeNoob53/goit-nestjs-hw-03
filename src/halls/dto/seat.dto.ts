import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsPositive } from 'class-validator';

/** Місце в залі. Окремого id немає: місце визначає пара row і seat. */
export class SeatDto {
  @ApiProperty({ example: 1, type: 'integer', minimum: 1 })
  @IsInt()
  @IsPositive()
  row: number;

  @ApiProperty({ example: 4, type: 'integer', minimum: 1 })
  @IsInt()
  @IsPositive()
  seat: number;
}
