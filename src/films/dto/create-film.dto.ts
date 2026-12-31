import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsPositive, IsString, Max } from 'class-validator';
import { MAX_INTEGER } from '../../shared/database.js';
import { Trim } from '../../shared/trim.decorator.js';

export class CreateFilmDto {
  @ApiProperty({ example: 'Тіні забутих предків' })
  @Trim()
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    example: 97,
    type: 'integer',
    minimum: 1,
    maximum: MAX_INTEGER,
    description: 'Тривалість у хвилинах',
  })
  @IsInt()
  @IsPositive()
  @Max(MAX_INTEGER)
  durationMinutes: number;

  @ApiProperty({
    example: 1965,
    type: 'integer',
    minimum: 1,
    maximum: MAX_INTEGER,
  })
  @IsInt()
  @IsPositive()
  @Max(MAX_INTEGER)
  releaseYear: number;
}
