import { ApiProperty } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { Showing } from '../../showings/entities/showing.entity.js';

@Entity('halls')
export class Hall {
  @ApiProperty({ format: 'uuid' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: 'Червона зала' })
  @Column({ type: 'varchar', unique: true })
  name: string;

  @ApiProperty({ example: 3, description: 'Кількість рядів' })
  @Column({ type: 'integer' })
  rows: number;

  @ApiProperty({ example: 5, description: 'Кількість місць у ряду' })
  @Column({ name: 'seats_per_row', type: 'integer' })
  seatsPerRow: number;

  /** Лише для порядку в переліку, у відповідь не потрапляє. */
  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
    select: false,
  })
  createdAt: Date;

  @OneToMany(() => Showing, (showing) => showing.hall)
  showings: Relation<Showing[]>;
}
