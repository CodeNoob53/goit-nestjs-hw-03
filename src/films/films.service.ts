import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { Showing } from '../showings/schemas/showing.schema.js';
import { CreateFilmDto } from './dto/create-film.dto.js';
import { FilmDto } from './dto/film.dto.js';
import { UpdateFilmDto } from './dto/update-film.dto.js';
import { Film } from './schemas/film.schema.js';

@Injectable()
export class FilmsService {
  constructor(
    @InjectModel(Film.name)
    private readonly filmModel: Model<Film>,
    @InjectModel(Showing.name)
    private readonly showingModel: Model<Showing>,
  ) {}

  async create(createFilmDto: CreateFilmDto): Promise<FilmDto> {
    return FilmDto.from(await this.filmModel.create(createFilmDto));
  }

  /** ObjectId починається з часу створення, тому _id задає порядок додавання. */
  async findAll(): Promise<FilmDto[]> {
    const films = await this.filmModel.find().sort({ _id: 1 });
    return films.map((film) => FilmDto.from(film));
  }

  async findOne(id: string): Promise<FilmDto> {
    const film = await this.filmModel.findById(id);
    if (!film) throw this.notFound(id);
    return FilmDto.from(film);
  }

  async exists(id: string): Promise<boolean> {
    return (await this.filmModel.exists({ _id: id })) !== null;
  }

  async update(id: string, updateFilmDto: UpdateFilmDto): Promise<FilmDto> {
    const film = await this.filmModel.findByIdAndUpdate(
      id,
      { $set: updateFilmDto },
      { returnDocument: 'after', runValidators: true },
    );
    if (!film) throw this.notFound(id);
    return FilmDto.from(film);
  }

  /** Зовнішніх ключів у MongoDB немає, тому сеанси фільму перевіряємо запитом. */
  async remove(id: string): Promise<void> {
    if (await this.showingModel.exists({ film: id })) {
      throw new ConflictException(
        `Фільм з id ${id} не можна видалити: на нього посилаються сеанси`,
      );
    }
    const { deletedCount } = await this.filmModel.deleteOne({ _id: id });
    if (deletedCount === 0) throw this.notFound(id);
  }

  private notFound(id: string): NotFoundException {
    return new NotFoundException(`Фільм з id ${id} не знайдено`);
  }
}
