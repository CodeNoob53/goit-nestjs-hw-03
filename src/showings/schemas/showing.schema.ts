import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, type Types } from 'mongoose';
import { Film } from '../../films/schemas/film.schema.js';
import { Hall } from '../../halls/schemas/hall.schema.js';
import { positiveInteger } from '../../shared/integer.js';
import { Booking, BookingSchema } from './booking.schema.js';
import { ShowingSeat, ShowingSeatSchema } from './showing-seat.schema.js';

/**
 * Сеанс разом зі своїми місцями та бронюваннями: лише так бронювання
 * вкладається в одне неподільне оновлення одного документа.
 */
@Schema()
export class Showing {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: Film.name,
    required: true,
    index: true,
  })
  film: Types.ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: Hall.name,
    required: true,
    index: true,
  })
  hall: Types.ObjectId;

  @Prop({ required: true })
  startsAt: Date;

  /** Ціна квитка в копійках. */
  @Prop(positiveInteger)
  price: number;

  @Prop({ type: [ShowingSeatSchema], required: true })
  seats: ShowingSeat[];

  @Prop({ type: [BookingSchema], default: [] })
  bookings: Booking[];
}

export const ShowingSchema = SchemaFactory.createForClass(Showing);

// Порядок розкладу і пошук сеансу за вкладеним бронюванням
ShowingSchema.index({ startsAt: 1, _id: 1 });
ShowingSchema.index({ 'bookings._id': 1 });
