import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { type Model, Types } from 'mongoose';
import { AppModule } from './app.module.js';
import { BookingsService } from './bookings/bookings.service.js';
import { Film } from './films/schemas/film.schema.js';
import { HallsService } from './halls/halls.service.js';
import { Hall } from './halls/schemas/hall.schema.js';
import { Showing } from './showings/schemas/showing.schema.js';

// Сталі id дають змогу впізнати вже засіяні записи під час повторного запуску
const FILMS = [
  {
    id: 'a00000000000000000000001',
    title: 'Тіні забутих предків',
    durationMinutes: 97,
    releaseYear: 1965,
  },
  {
    id: 'a00000000000000000000002',
    title: 'Земля',
    durationMinutes: 75,
    releaseYear: 1930,
  },
];

const HALLS = [
  { name: 'Великий зал', rows: 10, seatsPerRow: 12 },
  { name: 'Малий зал', rows: 4, seatsPerRow: 6 },
];

const SHOWINGS = [
  { film: 0, hall: 0, startsAt: '2030-05-20T18:30:00.000Z', price: 12500 },
  { film: 1, hall: 1, startsAt: '2030-05-21T10:00:00.000Z', price: 8000 },
  { film: 0, hall: 1, startsAt: '2030-05-22T16:00:00.000Z', price: 11000 },
  { film: 1, hall: 0, startsAt: '2030-05-23T20:15:00.000Z', price: 13000 },
].map((showing, index) => ({
  ...showing,
  id: `b0000000000000000000000${index + 1}`,
}));

const BOOKED_SEATS = [
  { row: 5, seat: 6 },
  { row: 5, seat: 7 },
];

const app = await NestFactory.createApplicationContext(AppModule, {
  logger: ['error', 'warn'],
});
try {
  const filmModel = app.get<Model<Film>>(getModelToken(Film.name));
  const hallModel = app.get<Model<Hall>>(getModelToken(Hall.name));
  const showingModel = app.get<Model<Showing>>(getModelToken(Showing.name));
  const hallsService = app.get(HallsService);
  const bookingsService = app.get(BookingsService);

  // $setOnInsert записує дані лише тоді, коли документа ще немає
  for (const { id, ...film } of FILMS) {
    await filmModel.updateOne(
      { _id: id },
      { $setOnInsert: film },
      { upsert: true },
    );
  }

  // Назва залу унікальна, тому зал шукаємо за нею
  const halls = [];
  for (const { name, ...size } of HALLS) {
    halls.push(
      await hallModel.findOneAndUpdate(
        { name },
        { $setOnInsert: size },
        { upsert: true, returnDocument: 'after' },
      ),
    );
  }

  for (const { id, film, hall, startsAt, price } of SHOWINGS) {
    await showingModel.updateOne(
      { _id: id },
      {
        $setOnInsert: {
          film: new Types.ObjectId(FILMS[film].id),
          hall: halls[hall]._id,
          startsAt: new Date(startsAt),
          price,
          seats: hallsService
            .getSeats(halls[hall])
            .map(({ row, seat }) => ({ row, seat, bookingId: null })),
          bookings: [],
        },
      },
      { upsert: true },
    );
  }

  const [{ id: showingId }] = SHOWINGS;
  if ((await bookingsService.findByShowing(showingId)).length === 0) {
    await bookingsService.create(showingId, { seats: BOOKED_SEATS });
  }
  console.log('Базу засіяно');
} finally {
  await app.close();
}
