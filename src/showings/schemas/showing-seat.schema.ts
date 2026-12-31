import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, type Types } from 'mongoose';
import { positiveInteger } from '../../shared/integer.js';

/** Місце на сеансі. Джерело істини про зайнятість — поле bookingId. */
@Schema({ _id: false })
export class ShowingSeat {
  @Prop(positiveInteger)
  row: number;

  @Prop(positiveInteger)
  seat: number;

  /** Бронювання з масиву bookings того самого сеансу; null — місце вільне. */
  @Prop({ type: MongooseSchema.Types.ObjectId, default: null })
  bookingId: Types.ObjectId | null;
}

export const ShowingSeatSchema = SchemaFactory.createForClass(ShowingSeat);
