import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  FOREIGN_KEY_VIOLATION,
  isDatabaseError,
  UNIQUE_VIOLATION,
} from '../shared/database.js';
import { CreateHallDto } from './dto/create-hall.dto.js';
import { HallWithSeatsDto } from './dto/hall-with-seats.dto.js';
import { SeatDto } from './dto/seat.dto.js';
import { Hall } from './entities/hall.entity.js';

@Injectable()
export class HallsService {
  constructor(
    @InjectRepository(Hall)
    private readonly hallsRepository: Repository<Hall>,
  ) {}

  /** Унікальність назви гарантує обмеження в базі. */
  async create(createHallDto: CreateHallDto): Promise<Hall> {
    try {
      const { id } = await this.hallsRepository.save(
        this.hallsRepository.create(createHallDto),
      );
      return await this.findOne(id);
    } catch (error) {
      if (isDatabaseError(error, UNIQUE_VIOLATION)) {
        throw new ConflictException(
          `Зал з назвою "${createHallDto.name}" вже існує`,
        );
      }
      throw error;
    }
  }

  findAll(): Promise<Hall[]> {
    return this.hallsRepository.find({
      order: { createdAt: 'ASC', id: 'ASC' },
    });
  }

  /** Пошук без винятку: код помилки обирає той, хто викликає. */
  findById(id: string): Promise<Hall | null> {
    return this.hallsRepository.findOneBy({ id });
  }

  async findOne(id: string): Promise<Hall> {
    const hall = await this.findById(id);
    if (!hall) {
      throw new NotFoundException(`Зал з id ${id} не знайдено`);
    }
    return hall;
  }

  async findOneWithSeats(id: string): Promise<HallWithSeatsDto> {
    const hall = await this.findOne(id);
    const { name, rows, seatsPerRow } = hall;
    return { id: hall.id, name, rows, seatsPerRow, seats: this.getSeats(hall) };
  }

  /** Обчислює місця залу: ряд за рядом, у ряду за зростанням номера. */
  getSeats({ rows, seatsPerRow }: Hall): SeatDto[] {
    return Array.from({ length: rows * seatsPerRow }, (_, index) => ({
      row: Math.floor(index / seatsPerRow) + 1,
      seat: (index % seatsPerRow) + 1,
    }));
  }

  /** Зал із сеансами не дає видалити зовнішній ключ у таблиці showings. */
  async remove(id: string): Promise<void> {
    await this.findOne(id);
    try {
      await this.hallsRepository.delete(id);
    } catch (error) {
      if (isDatabaseError(error, FOREIGN_KEY_VIOLATION)) {
        throw new ConflictException(
          `Зал з id ${id} не можна видалити: на нього посилаються сеанси`,
        );
      }
      throw error;
    }
  }
}
