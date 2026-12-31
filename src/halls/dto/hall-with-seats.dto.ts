import { ApiProperty, PickType } from '@nestjs/swagger';
import { Hall } from '../entities/hall.entity.js';
import { SeatDto } from './seat.dto.js';

export class HallWithSeatsDto extends PickType(Hall, [
  'id',
  'name',
  'rows',
  'seatsPerRow',
] as const) {
  @ApiProperty({ type: [SeatDto], description: 'Усі місця залу' })
  seats: SeatDto[];
}
