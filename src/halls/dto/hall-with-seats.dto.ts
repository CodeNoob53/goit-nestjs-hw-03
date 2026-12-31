import { ApiProperty } from '@nestjs/swagger';
import { HallDto } from './hall.dto.js';
import { SeatDto } from './seat.dto.js';

export class HallWithSeatsDto extends HallDto {
  @ApiProperty({ type: [SeatDto], description: 'Усі місця залу' })
  seats: SeatDto[];
}
