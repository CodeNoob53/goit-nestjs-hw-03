import { ApiProperty } from '@nestjs/swagger';
import { SeatDto } from '../../halls/dto/seat.dto.js';

/** Бронювання у відповіді API: місця без службових колонок. */
export class BookingDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  showingId: string;

  @ApiProperty({ type: [SeatDto] })
  seats: SeatDto[];

  @ApiProperty({
    example: 25000,
    description: 'Ціна сеансу, помножена на кількість місць, у копійках',
  })
  totalPrice: number;
}
