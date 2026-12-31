import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, FindOptionsWhere, Repository } from 'typeorm';
import { SeatDto } from '../halls/dto/seat.dto.js';
import { HallsService } from '../halls/halls.service.js';
import {
  isDatabaseError,
  MAX_INTEGER,
  UNIQUE_VIOLATION,
} from '../shared/database.js';
import { ShowingsService } from '../showings/showings.service.js';
import { BookingDto } from './dto/booking.dto.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { SeatStatusDto } from './dto/seat-status.dto.js';
import { BookingSeat } from './entities/booking-seat.entity.js';
import { Booking } from './entities/booking.entity.js';

const seatKey = ({ row, seat }: SeatDto) => `${row}:${seat}`;

const describeSeats = (seats: SeatDto[]) =>
  seats.map(({ row, seat }) => `ряд ${row} місце ${seat}`).join(', ');

const toBookingDto = (booking: Booking, seats: SeatDto[]): BookingDto => ({
  id: booking.id,
  showingId: booking.showingId,
  seats: seats.map(({ row, seat }) => ({ row, seat })),
  totalPrice: booking.totalPrice,
});

@Injectable()
export class BookingsService {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @InjectRepository(Booking)
    private readonly bookingsRepository: Repository<Booking>,
    @InjectRepository(BookingSeat)
    private readonly bookingSeatsRepository: Repository<BookingSeat>,
    private readonly showingsService: ShowingsService,
    private readonly hallsService: HallsService,
  ) {}

  /**
   * Записує бронювання і всі його місця однією транзакцією: усе або нічого.
   * Зайняте місце відхиляє унікальний індекс, тож одночасні запити безпечні.
   */
  async create(
    showingId: string,
    { seats }: CreateBookingDto,
  ): Promise<BookingDto> {
    const showing = await this.showingsService.findOne(showingId);

    const missing = seats.filter(
      ({ row, seat }) =>
        row > showing.hall.rows || seat > showing.hall.seatsPerRow,
    );
    if (missing.length > 0) {
      throw new BadRequestException(
        `Місць немає в залі: ${describeSeats(missing)}`,
      );
    }
    const totalPrice = showing.price * seats.length;
    if (totalPrice > MAX_INTEGER) {
      throw new BadRequestException(
        'Підсумкова ціна завелика: розділіть місця на кілька бронювань',
      );
    }

    // Сталий порядок вставки не дає двом бронюванням заблокувати одне одного
    const orderedSeats = seats.toSorted(
      (a, b) => a.row - b.row || a.seat - b.seat,
    );

    try {
      const booking = await this.dataSource.transaction(async (manager) => {
        const saved = await manager.save(
          manager.create(Booking, { showingId: showing.id, totalPrice }),
        );
        await manager.save(
          orderedSeats.map(({ row, seat }) =>
            manager.create(BookingSeat, {
              bookingId: saved.id,
              showingId: showing.id,
              row,
              seat,
            }),
          ),
        );
        return saved;
      });
      return toBookingDto(booking, seats);
    } catch (error) {
      if (isDatabaseError(error, UNIQUE_VIOLATION)) {
        throw new ConflictException(
          await this.describeConflict(showing.id, seats),
        );
      }
      throw error;
    }
  }

  findAll(): Promise<BookingDto[]> {
    return this.findBookings();
  }

  async findByShowing(showingId: string): Promise<BookingDto[]> {
    const { id } = await this.showingsService.findOne(showingId);
    return this.findBookings({ showingId: id });
  }

  async findSeats(showingId: string): Promise<SeatStatusDto[]> {
    const { id, hall } = await this.showingsService.findOne(showingId);
    const booked = await this.getBookedSeatKeys(id);
    return this.hallsService.getSeats(hall).map((place) => ({
      row: place.row,
      seat: place.seat,
      isBooked: booked.has(seatKey(place)),
    }));
  }

  /** Місця бронювання видаляє сама база: ON DELETE CASCADE. */
  async remove(id: string): Promise<void> {
    const { affected } = await this.bookingsRepository.delete(id);
    if (!affected) {
      throw new NotFoundException(`Бронювання з id ${id} не знайдено`);
    }
  }

  private async findBookings(
    where: FindOptionsWhere<Booking> = {},
  ): Promise<BookingDto[]> {
    const bookings = await this.bookingsRepository.find({
      where,
      relations: { seats: true },
      order: {
        createdAt: 'ASC',
        id: 'ASC',
        seats: { row: 'ASC', seat: 'ASC' },
      },
    });
    return bookings.map((booking) => toBookingDto(booking, booking.seats));
  }

  private async getBookedSeatKeys(showingId: string): Promise<Set<string>> {
    const seats = await this.bookingSeatsRepository.findBy({ showingId });
    return new Set(seats.map(seatKey));
  }

  private async describeConflict(
    showingId: string,
    seats: SeatDto[],
  ): Promise<string> {
    const booked = await this.getBookedSeatKeys(showingId);
    const taken = seats.filter((place) => booked.has(seatKey(place)));
    // Поки формуємо відповідь, місце могли звільнити
    return taken.length > 0
      ? `Місця вже заброньовані: ${describeSeats(taken)}`
      : 'Одне або кілька місць уже заброньовані';
  }
}
