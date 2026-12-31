import 'dotenv/config';
import { DataSource } from 'typeorm';
import { BookingSeat } from './bookings/entities/booking-seat.entity.js';
import { Booking } from './bookings/entities/booking.entity.js';
import { validate } from './config/environment-variables.js';
import { Film } from './films/entities/film.entity.js';
import { Hall } from './halls/entities/hall.entity.js';
import { CreateCinemaSchema1798651313210 } from './migrations/1798651313210-CreateCinemaSchema.js';
import { Showing } from './showings/entities/showing.entity.js';

// CLI TypeORM і seed працюють поза NestJS, тому ConfigService тут недоступний
const env = validate(process.env);

export default new DataSource({
  type: 'postgres',
  uuidExtension: 'pgcrypto',
  host: env.POSTGRES_HOST,
  port: env.POSTGRES_PORT,
  username: env.POSTGRES_USER,
  password: env.POSTGRES_PASSWORD,
  database: env.POSTGRES_DB,
  synchronize: false,
  entities: [Film, Hall, Showing, Booking, BookingSeat],
  // Нову міграцію після генерації треба додати сюди
  migrations: [CreateCinemaSchema1798651313210],
});
