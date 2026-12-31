import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../shared/error-response.dto.js';
import { uuidParamPipe } from '../shared/uuid-param.pipe.js';
import { BookingsService } from './bookings.service.js';
import { BookingDto } from './dto/booking.dto.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { SeatStatusDto } from './dto/seat-status.dto.js';

/** Маршрути сеансу, що залежать від бронювань: місця та самі бронювання. */
@ApiTags('bookings')
@ApiNotFoundResponse({
  type: ErrorResponseDto,
  description: 'Сеанс не знайдено',
})
@Controller('showings/:id')
export class ShowingBookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get('seats')
  @ApiOperation({ summary: 'Отримати місця сеансу з ознакою зайнятості' })
  @ApiOkResponse({ type: [SeatStatusDto] })
  findSeats(@Param('id', uuidParamPipe) id: string): Promise<SeatStatusDto[]> {
    return this.bookingsService.findSeats(id);
  }

  @Post('bookings')
  @ApiOperation({ summary: 'Забронювати місця на сеанс' })
  @ApiCreatedResponse({ type: BookingDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'Масив порожній чи некоректний, місце повторюється або його немає в залі',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Хоча б одне місце зайняте; жодне місце не заброньовано',
  })
  create(
    @Param('id', uuidParamPipe) id: string,
    @Body() createBookingDto: CreateBookingDto,
  ): Promise<BookingDto> {
    return this.bookingsService.create(id, createBookingDto);
  }

  @Get('bookings')
  @ApiOperation({ summary: 'Отримати бронювання сеансу' })
  @ApiOkResponse({ type: [BookingDto] })
  findByShowing(@Param('id', uuidParamPipe) id: string): Promise<BookingDto[]> {
    return this.bookingsService.findByShowing(id);
  }
}
