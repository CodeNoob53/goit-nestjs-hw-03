import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { type Model, Types } from 'mongoose';
import { SeatDto } from '../halls/dto/seat.dto.js';
import { HallsService } from '../halls/halls.service.js';
import type { Booking } from '../showings/schemas/booking.schema.js';
import { Showing } from '../showings/schemas/showing.schema.js';
import { ShowingsService } from '../showings/showings.service.js';
import { BookingDto } from './dto/booking.dto.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { SeatStatusDto } from './dto/seat-status.dto.js';

const describeSeats = (seats: SeatDto[]) =>
  seats.map(({ row, seat }) => `ряд ${row} місце ${seat}`).join(', ');

@Injectable()
export class BookingsService {
  constructor(
    @InjectModel(Showing.name)
    private readonly showingModel: Model<Showing>,
    private readonly showingsService: ShowingsService,
    private readonly hallsService: HallsService,
  ) {}

  /**
   * Займає місця й записує бронювання одним оновленням документа сеансу.
   * Умова «всі місця вільні» стоїть у фільтрі того самого оновлення, тому
   * одночасні запити не можуть продати місце двічі.
   */
  async create(
    showingId: string,
    createBookingDto: CreateBookingDto,
  ): Promise<BookingDto> {
    const { price, hall } = await this.showingsService.findFields(
      showingId,
      'price',
      'hall',
    );
    // Фільтр оновлення не відрізняє неіснуюче місце від зайнятого
    await this.checkHallBounds(hall, createBookingDto.seats);

    const seats = createBookingDto.seats
      .map(({ row, seat }) => ({ row, seat }))
      .sort((a, b) => a.row - b.row || a.seat - b.seat);
    const booking: Booking = {
      _id: new Types.ObjectId(),
      seats,
      totalPrice: price * seats.length,
      createdAt: new Date(),
    };

    const { matchedCount } = await this.showingModel.updateOne(
      {
        _id: showingId,
        $and: seats.map(({ row, seat }) => ({
          seats: { $elemMatch: { row, seat, bookingId: null } },
        })),
      },
      {
        $set: { 'seats.$[target].bookingId': booking._id },
        $push: { bookings: booking },
      },
      {
        arrayFilters: [
          {
            $or: seats.map(({ row, seat }) => ({
              'target.row': row,
              'target.seat': seat,
            })),
          },
        ],
      },
    );
    if (matchedCount === 0) {
      throw new ConflictException(
        await this.describeConflict(showingId, seats),
      );
    }
    return BookingDto.from(booking, new Types.ObjectId(showingId));
  }

  /** Збирає вкладені бронювання з усіх сеансів у порядку створення. */
  async findAll(): Promise<BookingDto[]> {
    const rows = await this.showingModel.aggregate<{
      _id: Types.ObjectId;
      booking: Booking;
    }>([
      { $unwind: '$bookings' },
      { $project: { booking: '$bookings' } },
      { $sort: { 'booking.createdAt': 1, 'booking._id': 1 } },
    ]);
    return rows.map(({ _id, booking }) => BookingDto.from(booking, _id));
  }

  /** $push додає в кінець масиву, тож порядок уже відповідає створенню. */
  async findByShowing(showingId: string): Promise<BookingDto[]> {
    const { _id, bookings } = await this.showingsService.findFields(
      showingId,
      'bookings',
    );
    return bookings.map((booking) => BookingDto.from(booking, _id));
  }

  async findSeats(showingId: string): Promise<SeatStatusDto[]> {
    const { seats } = await this.showingsService.findFields(showingId, 'seats');
    return seats.map(({ row, seat, bookingId }) => ({
      row,
      seat,
      isBooked: bookingId !== null,
    }));
  }

  /** Звільняє місця й видаляє запис бронювання одним оновленням. */
  async remove(id: string): Promise<void> {
    const bookingId = new Types.ObjectId(id);
    const { matchedCount } = await this.showingModel.updateOne(
      { 'bookings._id': bookingId },
      {
        $set: { 'seats.$[target].bookingId': null },
        $pull: { bookings: { _id: bookingId } },
      },
      { arrayFilters: [{ 'target.bookingId': bookingId }] },
    );
    if (matchedCount === 0) {
      throw new NotFoundException(`Бронювання з id ${id} не знайдено`);
    }
  }

  private async checkHallBounds(
    hallId: Types.ObjectId,
    seats: SeatDto[],
  ): Promise<void> {
    const { rows, seatsPerRow } = await this.hallsService.findOne(
      hallId.toString(),
    );
    const missing = seats.filter(
      ({ row, seat }) => row > rows || seat > seatsPerRow,
    );
    if (missing.length > 0) {
      throw new BadRequestException(
        `Місць немає в залі: ${describeSeats(missing)}`,
      );
    }
  }

  /** Лише для тексту помилки: рішення про конфлікт уже ухвалила база. */
  private async describeConflict(
    showingId: string,
    seats: SeatDto[],
  ): Promise<string> {
    const booked = new Set(
      (await this.findSeats(showingId))
        .filter(({ isBooked }) => isBooked)
        .map(({ row, seat }) => `${row}:${seat}`),
    );
    const taken = seats.filter(({ row, seat }) => booked.has(`${row}:${seat}`));
    // Поки формуємо відповідь, місце могли звільнити
    return taken.length > 0
      ? `Місця вже заброньовані: ${describeSeats(taken)}`
      : 'Одне або кілька місць уже заброньовані';
  }
}
