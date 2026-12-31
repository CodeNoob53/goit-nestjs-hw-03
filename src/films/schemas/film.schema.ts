import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { positiveInteger } from '../../shared/integer.js';

@Schema()
export class Film {
  @Prop({ required: true })
  title: string;

  /** Тривалість у хвилинах. */
  @Prop(positiveInteger)
  durationMinutes: number;

  @Prop(positiveInteger)
  releaseYear: number;
}

export const FilmSchema = SchemaFactory.createForClass(Film);
