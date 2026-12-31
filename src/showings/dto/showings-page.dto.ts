import { ApiProperty } from '@nestjs/swagger';
import { ShowingDetailsDto } from './showing-details.dto.js';

/** Одна сторінка розкладу. */
export class ShowingsPageDto {
  @ApiProperty({
    type: [ShowingDetailsDto],
    description: 'Сеанси поточної сторінки',
  })
  items: ShowingDetailsDto[];

  @ApiProperty({
    example: 42,
    type: 'integer',
    description: 'Скільки всього сеансів відповідає фільтрам',
  })
  total: number;

  @ApiProperty({ example: 1, type: 'integer', description: 'Номер сторінки' })
  page: number;

  @ApiProperty({ example: 20, type: 'integer', description: 'Розмір сторінки' })
  limit: number;
}
