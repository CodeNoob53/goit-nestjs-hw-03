import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FOREIGN_KEY_VIOLATION, isDatabaseError } from '../shared/database.js';
import { CreateFilmDto } from './dto/create-film.dto.js';
import { UpdateFilmDto } from './dto/update-film.dto.js';
import { Film } from './entities/film.entity.js';

@Injectable()
export class FilmsService {
  constructor(
    @InjectRepository(Film)
    private readonly filmsRepository: Repository<Film>,
  ) {}

  async create(createFilmDto: CreateFilmDto): Promise<Film> {
    const { id } = await this.filmsRepository.save(
      this.filmsRepository.create(createFilmDto),
    );
    return this.findOne(id);
  }

  findAll(): Promise<Film[]> {
    return this.filmsRepository.find({
      order: { createdAt: 'ASC', id: 'ASC' },
    });
  }

  /** Пошук без винятку: код помилки обирає той, хто викликає. */
  findById(id: string): Promise<Film | null> {
    return this.filmsRepository.findOneBy({ id });
  }

  async findOne(id: string): Promise<Film> {
    const film = await this.findById(id);
    if (!film) {
      throw new NotFoundException(`Фільм з id ${id} не знайдено`);
    }
    return film;
  }

  async update(id: string, updateFilmDto: UpdateFilmDto): Promise<Film> {
    const film = await this.findOne(id);
    return this.filmsRepository.save(
      this.filmsRepository.merge(film, updateFilmDto),
    );
  }

  /** Фільм із сеансами не дає видалити зовнішній ключ у таблиці showings. */
  async remove(id: string): Promise<void> {
    await this.findOne(id);
    try {
      await this.filmsRepository.delete(id);
    } catch (error) {
      if (isDatabaseError(error, FOREIGN_KEY_VIOLATION)) {
        throw new ConflictException(
          `Фільм з id ${id} не можна видалити: на нього посилаються сеанси`,
        );
      }
      throw error;
    }
  }
}
