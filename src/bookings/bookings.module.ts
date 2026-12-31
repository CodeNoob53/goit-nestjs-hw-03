import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HallsModule } from '../halls/halls.module.js';
import { Showing, ShowingSchema } from '../showings/schemas/showing.schema.js';
import { ShowingsModule } from '../showings/showings.module.js';
import { BookingsController } from './bookings.controller.js';
import { BookingsService } from './bookings.service.js';
import { ShowingBookingsController } from './showing-bookings.controller.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Showing.name, schema: ShowingSchema }]),
    ShowingsModule,
    HallsModule,
  ],
  controllers: [BookingsController, ShowingBookingsController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}
