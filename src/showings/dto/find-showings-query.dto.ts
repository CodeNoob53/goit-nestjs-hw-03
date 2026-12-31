import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsISO8601,
  IsMongoId,
  IsOptional,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { MAX_INTEGER } from '../../shared/integer.js';
import { OBJECT_ID_FORMAT, objectIdSchema } from '../../shared/object-id.js';

export enum SortOrder {
  Asc = 'asc',
  Desc = 'desc',
}

export class FindShowingsQueryDto {
  @ApiPropertyOptional({
    ...objectIdSchema,
    description: 'Лише сеанси цього фільму',
  })
  @IsOptional()
  @IsMongoId({ message: `$property ${OBJECT_ID_FORMAT}` })
  filmId?: string;

  @ApiPropertyOptional({
    example: '2030-05-20',
    description: 'Лише сеанси, що починаються цієї доби (UTC), YYYY-MM-DD',
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'date має бути у форматі YYYY-MM-DD',
  })
  @IsISO8601(
    { strict: true },
    { message: 'date має бути наявною календарною датою' },
  )
  date?: string;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    default: 1,
    description: 'Номер сторінки',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_INTEGER)
  page: number = 1;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 100,
    default: 20,
    description: 'Кількість записів на сторінці',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;

  @ApiPropertyOptional({
    enum: SortOrder,
    default: SortOrder.Asc,
    description: 'Порядок за часом початку',
  })
  @IsOptional()
  @IsEnum(SortOrder)
  sort: SortOrder = SortOrder.Asc;
}
