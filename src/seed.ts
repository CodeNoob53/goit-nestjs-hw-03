import dataSource from './data-source.js';
import { BookingSeat } from './bookings/entities/booking-seat.entity.js';
import { Booking } from './bookings/entities/booking.entity.js';
import { Film } from './films/entities/film.entity.js';
import { Hall } from './halls/entities/hall.entity.js';
import { Showing } from './showings/entities/showing.entity.js';

// Сталі id дають змогу впізнати вже засіяні записи під час повторного запуску
const FILMS = [
  {
    id: 'a0000000-0000-4000-8000-000000000001',
    title: 'Тіні забутих предків',
    durationMinutes: 97,
    releaseYear: 1965,
  },
  {
    id: 'a0000000-0000-4000-8000-000000000002',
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
  id: `b0000000-0000-4000-8000-00000000000${index + 1}`,
}));

const BOOKED_SEATS = [
  { row: 5, seat: 6 },
  { row: 5, seat: 7 },
];

async function seed(): Promise<void> {
  await dataSource.transaction(async (manager) => {
    for (const film of FILMS) {
      if (!(await manager.existsBy(Film, { id: film.id }))) {
        await manager.insert(Film, film);
      }
    }

    // Назва залу унікальна, тому зал шукаємо за нею
    const hallIds: string[] = [];
    for (const data of HALLS) {
      const hall =
        (await manager.findOneBy(Hall, { name: data.name })) ??
        (await manager.save(manager.create(Hall, data)));
      hallIds.push(hall.id);
    }

    for (const { id, film, hall, startsAt, price } of SHOWINGS) {
      if (!(await manager.existsBy(Showing, { id }))) {
        await manager.insert(Showing, {
          id,
          filmId: FILMS[film].id,
          hallId: hallIds[hall],
          startsAt: new Date(startsAt),
          price,
        });
      }
    }

    const { id: showingId, price } = SHOWINGS[0];
    if (!(await manager.existsBy(Booking, { showingId }))) {
      const booking = await manager.save(
        manager.create(Booking, {
          showingId,
          totalPrice: price * BOOKED_SEATS.length,
        }),
      );
      await manager.insert(
        BookingSeat,
        BOOKED_SEATS.map((place) => ({
          ...place,
          bookingId: booking.id,
          showingId,
        })),
      );
    }
  });
}

await dataSource.initialize();
try {
  await seed();
  console.log('Базу засіяно');
} finally {
  await dataSource.destroy();
}
