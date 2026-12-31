import { ApiProperty } from '@nestjs/swagger';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { Booking } from '../../bookings/entities/booking.entity.js';
import { Film } from '../../films/entities/film.entity.js';
import { Hall } from '../../halls/entities/hall.entity.js';

@Entity('showings')
export class Showing {
  @ApiProperty({ format: 'uuid' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ format: 'uuid' })
  @Index()
  @Column({ name: 'film_id', type: 'uuid' })
  filmId: string;

  @ApiProperty({ format: 'uuid' })
  @Index()
  @Column({ name: 'hall_id', type: 'uuid' })
  hallId: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2030-05-20T18:30:00.000Z',
    description: 'Час початку, ISO 8601 в UTC',
  })
  @Index()
  @Column({ name: 'starts_at', type: 'timestamptz' })
  startsAt: Date;

  @ApiProperty({ example: 12500, description: 'Ціна квитка в копійках' })
  @Column({ type: 'integer' })
  price: number;

  // Без onDelete: база не дає видалити фільм або зал, на який є сеанси
  @ManyToOne(() => Film, (film) => film.showings, { nullable: false })
  @JoinColumn({ name: 'film_id' })
  film: Relation<Film>;

  @ManyToOne(() => Hall, (hall) => hall.showings, { nullable: false })
  @JoinColumn({ name: 'hall_id' })
  hall: Relation<Hall>;

  @OneToMany(() => Booking, (booking) => booking.showing)
  bookings: Relation<Booking[]>;
}
