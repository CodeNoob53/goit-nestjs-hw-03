import {
  ConflictException,
  Injectable,
  NotFoundException,
  type OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { isDuplicateKeyError } from '../shared/mongo-errors.js';
import { Showing } from '../showings/schemas/showing.schema.js';
import { CreateHallDto } from './dto/create-hall.dto.js';
import { HallWithSeatsDto } from './dto/hall-with-seats.dto.js';
import { HallDto } from './dto/hall.dto.js';
import { SeatDto } from './dto/seat.dto.js';
import { Hall } from './schemas/hall.schema.js';

@Injectable()
export class HallsService implements OnModuleInit {
  constructor(
    @InjectModel(Hall.name)
    private readonly hallModel: Model<Hall>,
    @InjectModel(Showing.name)
    private readonly showingModel: Model<Showing>,
  ) {}

  /** Mongoose будує індекси у фоні, а без унікального працювати не можна. */
  async onModuleInit(): Promise<void> {
    await this.hallModel.init();
  }

  /** Унікальність назви гарантує індекс у базі. */
  async create(createHallDto: CreateHallDto): Promise<HallDto> {
    try {
      return HallDto.from(await this.hallModel.create(createHallDto));
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictException(
          `Зал з назвою "${createHallDto.name}" вже існує`,
        );
      }
      throw error;
    }
  }

  async findAll(): Promise<HallDto[]> {
    const halls = await this.hallModel.find().sort({ _id: 1 });
    return halls.map((hall) => HallDto.from(hall));
  }

  /** Пошук без винятку: код помилки обирає той, хто викликає. */
  async findById(id: string): Promise<HallDto | null> {
    const hall = await this.hallModel.findById(id);
    return hall && HallDto.from(hall);
  }

  async findOne(id: string): Promise<HallDto> {
    const hall = await this.findById(id);
    if (!hall) throw this.notFound(id);
    return hall;
  }

  async findOneWithSeats(id: string): Promise<HallWithSeatsDto> {
    const hall = await this.findOne(id);
    const { name, rows, seatsPerRow } = hall;
    return { id, name, rows, seatsPerRow, seats: this.getSeats(hall) };
  }

  /** Обчислює місця залу: ряд за рядом, у ряду за зростанням номера. */
  getSeats({ rows, seatsPerRow }: Hall): SeatDto[] {
    return Array.from({ length: rows * seatsPerRow }, (_, index) => ({
      row: Math.floor(index / seatsPerRow) + 1,
      seat: (index % seatsPerRow) + 1,
    }));
  }

  /** Зовнішніх ключів у MongoDB немає, тому сеанси залу перевіряємо запитом. */
  async remove(id: string): Promise<void> {
    if (await this.showingModel.exists({ hall: id })) {
      throw new ConflictException(
        `Зал з id ${id} не можна видалити: на нього посилаються сеанси`,
      );
    }
    const { deletedCount } = await this.hallModel.deleteOne({ _id: id });
    if (deletedCount === 0) throw this.notFound(id);
  }

  private notFound(id: string): NotFoundException {
    return new NotFoundException(`Зал з id ${id} не знайдено`);
  }
}
