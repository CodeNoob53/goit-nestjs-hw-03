import { ApiProperty } from '@nestjs/swagger';
import type { Types } from 'mongoose';
import { SeatDto } from '../../halls/dto/seat.dto.js';
import { objectIdSchema } from '../../shared/object-id.js';
import type { Booking } from '../../showings/schemas/booking.schema.js';

/** Бронювання у відповіді API. */
export class BookingDto {
  @ApiProperty(objectIdSchema)
  id: string;

  @ApiProperty(objectIdSchema)
  showingId: string;

  @ApiProperty({ type: [SeatDto], description: 'За рядом і номером місця' })
  seats: SeatDto[];

  @ApiProperty({
    example: 25000,
    description: 'Ціна сеансу, помножена на кількість місць, у копійках',
  })
  totalPrice: number;

  static from(booking: Booking, showingId: Types.ObjectId): BookingDto {
    const dto = new BookingDto();
    dto.id = booking._id.toString();
    dto.showingId = showingId.toString();
    dto.seats = booking.seats.map(({ row, seat }) => ({ row, seat }));
    dto.totalPrice = booking.totalPrice;
    return dto;
  }
}
