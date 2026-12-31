import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FilmsService } from '../films/films.service.js';
import { HallsService } from '../halls/halls.service.js';
import { CreateShowingDto } from './dto/create-showing.dto.js';
import {
  FindShowingsQueryDto,
  SortOrder,
} from './dto/find-showings-query.dto.js';
import { ShowingDetailsDto } from './dto/showing-details.dto.js';
import { ShowingsPageDto } from './dto/showings-page.dto.js';
import { Showing } from './entities/showing.entity.js';

const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class ShowingsService {
  constructor(
    @InjectRepository(Showing)
    private readonly showingsRepository: Repository<Showing>,
    private readonly filmsService: FilmsService,
    private readonly hallsService: HallsService,
  ) {}

  async create(createShowingDto: CreateShowingDto): Promise<Showing> {
    const { filmId, hallId, price } = createShowingDto;
    if (!(await this.filmsService.findById(filmId))) {
      throw new BadRequestException(`Фільм з id ${filmId} не знайдено`);
    }
    if (!(await this.hallsService.findById(hallId))) {
      throw new BadRequestException(`Зал з id ${hallId} не знайдено`);
    }
    const startsAt = this.parseFutureDate(createShowingDto.startsAt);
    return this.showingsRepository.save(
      this.showingsRepository.create({ filmId, hallId, startsAt, price }),
    );
  }

  async findAll(query: FindShowingsQueryDto): Promise<ShowingsPageDto> {
    const { filmId, date, page, limit, sort } = query;
    const builder = this.showingsRepository
      .createQueryBuilder('showing')
      .innerJoinAndSelect('showing.film', 'film')
      .innerJoinAndSelect('showing.hall', 'hall');

    if (filmId) {
      builder.andWhere('showing.filmId = :filmId', { filmId });
    }
    if (date) {
      const dayStart = new Date(`${date}T00:00:00.000Z`);
      const dayEnd = new Date(dayStart.getTime() + DAY_MS);
      builder
        .andWhere('showing.startsAt >= :dayStart', { dayStart })
        .andWhere('showing.startsAt < :dayEnd', { dayEnd });
    }

    // Обидва зв'язки «багато до одного» не множать рядки, тому вистачає LIMIT
    const [showings, total] = await builder
      .orderBy('showing.startsAt', sort === SortOrder.Desc ? 'DESC' : 'ASC')
      .addOrderBy('showing.id', 'ASC')
      .offset((page - 1) * limit)
      .limit(limit)
      .getManyAndCount();

    return {
      items: showings.map((showing) => this.toDetails(showing)),
      total,
      page,
      limit,
    };
  }

  /** Сеанс разом із фільмом і залом. */
  async findOne(id: string): Promise<Showing> {
    const showing = await this.showingsRepository.findOne({
      where: { id },
      relations: { film: true, hall: true },
    });
    if (!showing) {
      throw new NotFoundException(`Сеанс з id ${id} не знайдено`);
    }
    return showing;
  }

  async findOneDetails(id: string): Promise<ShowingDetailsDto> {
    return this.toDetails(await this.findOne(id));
  }

  /** Зводить дату до UTC, щоб сортування й фільтр не залежали від сервера. */
  private parseFutureDate(value: string): Date {
    const hasTimeWithoutOffset = /T[\d:.,]+$/.test(value);
    const date = new Date(hasTimeWithoutOffset ? `${value}Z` : value);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException(
        'startsAt має бути коректною датою ISO 8601',
      );
    }
    if (date.getTime() <= Date.now()) {
      throw new BadRequestException(
        'startsAt має вказувати на момент у майбутньому',
      );
    }
    return date;
  }

  private toDetails(showing: Showing): ShowingDetailsDto {
    return {
      id: showing.id,
      filmTitle: showing.film.title,
      hallName: showing.hall.name,
      startsAt: showing.startsAt,
      price: showing.price,
    };
  }
}
