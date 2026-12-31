import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { type Model, type QueryFilter, Types } from 'mongoose';
import { FilmsService } from '../films/films.service.js';
import { HallsService } from '../halls/halls.service.js';
import type { WithId } from '../shared/object-id.js';
import { CreateShowingDto } from './dto/create-showing.dto.js';
import {
  FindShowingsQueryDto,
  SortOrder,
} from './dto/find-showings-query.dto.js';
import {
  type PopulatedRefs,
  ShowingDetailsDto,
} from './dto/showing-details.dto.js';
import { ShowingDto } from './dto/showing.dto.js';
import { ShowingsPageDto } from './dto/showings-page.dto.js';
import { Showing } from './schemas/showing.schema.js';

const DAY_MS = 24 * 60 * 60 * 1000;

// Масиви місць і бронювань у розкладі не потрібні, тому база їх не віддає
const DETAILS_FIELDS = 'film hall startsAt price';
const DETAILS_REFS = [
  { path: 'film', select: 'title' },
  { path: 'hall', select: 'name' },
];

@Injectable()
export class ShowingsService {
  constructor(
    @InjectModel(Showing.name)
    private readonly showingModel: Model<Showing>,
    private readonly filmsService: FilmsService,
    private readonly hallsService: HallsService,
  ) {}

  /** Одразу розгортає схему залу в масив вільних місць сеансу. */
  async create(createShowingDto: CreateShowingDto): Promise<ShowingDto> {
    const { filmId, hallId, price } = createShowingDto;
    if (!(await this.filmsService.exists(filmId))) {
      throw new BadRequestException(`Фільм з id ${filmId} не знайдено`);
    }
    const hall = await this.hallsService.findById(hallId);
    if (!hall) {
      throw new BadRequestException(`Зал з id ${hallId} не знайдено`);
    }
    const startsAt = this.parseFutureDate(createShowingDto.startsAt);
    const showing = await this.showingModel.create({
      film: new Types.ObjectId(filmId),
      hall: new Types.ObjectId(hallId),
      startsAt,
      price,
      seats: this.hallsService
        .getSeats(hall)
        .map(({ row, seat }) => ({ row, seat, bookingId: null })),
      bookings: [],
    });
    return ShowingDto.from(showing);
  }

  async findAll(query: FindShowingsQueryDto): Promise<ShowingsPageDto> {
    const { filmId, date, page, limit, sort } = query;
    const filter: QueryFilter<Showing> = {};
    if (filmId) {
      filter.film = new Types.ObjectId(filmId);
    }
    if (date) {
      const dayStart = new Date(`${date}T00:00:00.000Z`);
      const dayEnd = new Date(dayStart.getTime() + DAY_MS);
      filter.startsAt = { $gte: dayStart, $lt: dayEnd };
    }

    const [showings, total] = await Promise.all([
      this.showingModel
        .find(filter)
        .select(DETAILS_FIELDS)
        .sort({ startsAt: sort === SortOrder.Desc ? -1 : 1, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate<PopulatedRefs>(DETAILS_REFS),
      this.showingModel.countDocuments(filter),
    ]);

    return {
      items: showings.map((showing) => ShowingDetailsDto.from(showing)),
      total,
      page,
      limit,
    };
  }

  async findOne(id: string): Promise<ShowingDetailsDto> {
    const showing = await this.showingModel
      .findById(id)
      .select(DETAILS_FIELDS)
      .populate<PopulatedRefs>(DETAILS_REFS);
    if (!showing) throw this.notFound(id);
    return ShowingDetailsDto.from(showing);
  }

  /** Лише вказані поля сеансу, без обгортки документа Mongoose. */
  async findFields<K extends keyof Showing>(
    id: string,
    ...fields: K[]
  ): Promise<WithId<Pick<Showing, K>>> {
    const showing = await this.showingModel
      .findById(id)
      .select(fields)
      .lean<WithId<Pick<Showing, K>>>();
    if (!showing) throw this.notFound(id);
    return showing;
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

  private notFound(id: string): NotFoundException {
    return new NotFoundException(`Сеанс з id ${id} не знайдено`);
  }
}
