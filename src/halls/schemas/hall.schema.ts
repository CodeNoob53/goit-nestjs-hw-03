import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { positiveInteger } from '../../shared/integer.js';

/** Зал. Перелік місць не зберігається: його обчислюють з rows і seatsPerRow. */
@Schema()
export class Hall {
  @Prop({ required: true, unique: true })
  name: string;

  @Prop(positiveInteger)
  rows: number;

  @Prop(positiveInteger)
  seatsPerRow: number;
}

export const HallSchema = SchemaFactory.createForClass(Hall);
