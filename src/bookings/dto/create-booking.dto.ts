import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsObject,
  ValidateNested,
} from 'class-validator';
import { SeatDto } from '../../halls/dto/seat.dto.js';

export class CreateBookingDto {
  @ApiProperty({
    type: [SeatDto],
    minItems: 1,
    description: 'Місця без повторів',
    example: [
      { row: 1, seat: 4 },
      { row: 1, seat: 5 },
    ],
  })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique((place?: SeatDto) => `${place?.row}:${place?.seat}`, {
    message: 'seats не може містити те саме місце двічі',
  })
  // ValidateNested пропускає вкладені масиви, тому тип елемента перевіряємо окремо
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => SeatDto)
  seats: SeatDto[];
}
