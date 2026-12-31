import { ApiProperty } from '@nestjs/swagger';
import { SeatDto } from '../../halls/dto/seat.dto.js';

export class SeatStatusDto extends SeatDto {
  @ApiProperty({ example: false, description: 'Чи зайняте місце на сеансі' })
  isBooked: boolean;
}
