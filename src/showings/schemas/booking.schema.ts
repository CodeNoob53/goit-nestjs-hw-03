import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, type Types } from 'mongoose';
import { positiveInteger } from '../../shared/integer.js';

/** Заброньоване місце: копія пари row і seat з масиву seats сеансу. */
@Schema({ _id: false })
export class BookedSeat {
  @Prop(positiveInteger)
  row: number;

  @Prop(positiveInteger)
  seat: number;
}

export const BookedSeatSchema = SchemaFactory.createForClass(BookedSeat);

/** Бронювання всередині документа сеансу. */
@Schema()
export class Booking {
  /** Генерується в коді: той самий id записується і в місця сеансу. */
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  _id: Types.ObjectId;

  @Prop({ type: [BookedSeatSchema], required: true })
  seats: BookedSeat[];

  /** Підсумкова ціна в копійках. */
  @Prop(positiveInteger)
  totalPrice: number;

  @Prop({ required: true })
  createdAt: Date;
}

export const BookingSchema = SchemaFactory.createForClass(Booking);
