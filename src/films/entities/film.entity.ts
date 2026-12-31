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

@Entity('films')
export class Film {
  @ApiProperty({ format: 'uuid' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: 'Тіні забутих предків' })
  @Column({ type: 'varchar' })
  title: string;

  @ApiProperty({ example: 97, description: 'Тривалість у хвилинах' })
  @Column({ name: 'duration_minutes', type: 'integer' })
  durationMinutes: number;

  @ApiProperty({ example: 1965 })
  @Column({ name: 'release_year', type: 'integer' })
  releaseYear: number;

  /** Лише для порядку в переліку, у відповідь не потрапляє. */
  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
    select: false,
  })
  createdAt: Date;

  @OneToMany(() => Showing, (showing) => showing.film)
  showings: Relation<Showing[]>;
}
