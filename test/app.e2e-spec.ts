import { INestApplication, ValidationPipe } from '@nestjs/common';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import type { Connection, Model } from 'mongoose';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter.js';
import { Film } from '../src/films/schemas/film.schema.js';
import { Hall } from '../src/halls/schemas/hall.schema.js';
import { Showing } from '../src/showings/schemas/showing.schema.js';

const UNKNOWN_ID = '111111111111111111111111';
const OBJECT_ID = /^[0-9a-f]{24}$/;

describe('Cinema API (e2e)', () => {
  let app: INestApplication<App>;
  let showingModel: Model<Showing>;
  const api = () => request(app.getHttpServer());

  const createFilm = async (title = 'Film') =>
    (
      await api()
        .post('/films')
        .send({ title, durationMinutes: 90, releaseYear: 2000 })
        .expect(201)
    ).body;
  const createHall = async (name = 'Hall') =>
    (
      await api()
        .post('/halls')
        .send({ name, rows: 3, seatsPerRow: 5 })
        .expect(201)
    ).body;
  const postShowing = (body: object) => api().post('/showings').send(body);
  const createShowing = async (startsAt = '2090-01-01T10:00:00.000Z') => {
    const film = await createFilm();
    const hall = await createHall();
    const showing = (
      await postShowing({
        filmId: film.id,
        hallId: hall.id,
        startsAt,
        price: 12500,
      }).expect(201)
    ).body;
    return { film, hall, showing };
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    // Ті самі налаштування, що в main.ts
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
    // Запобіжник: колекції нижче очищаються, тому це може бути лише тестова база
    const { name } = app.get<Connection>(getConnectionToken());
    if (!name.endsWith('_test')) throw new Error(`Не тестова: ${name}`);
    showingModel = app.get(getModelToken(Showing.name));
  });

  beforeEach(() =>
    Promise.all(
      [Film, Hall, Showing].map(({ name }) =>
        app.get<Model<unknown>>(getModelToken(name)).deleteMany(),
      ),
    ),
  );

  afterAll(() => app?.close());

  describe('identifiers', () => {
    // Останній рядок на 12 символів драйвер вважає коректним ObjectId
    it.each(['abc', '11111111-1111-4111-8111-111111111111', 'twelve_chars'])(
      'rejects %s with 400 on every route',
      async (id) => {
        const seats = [{ row: 1, seat: 1 }];
        const responses = await Promise.all([
          api().get(`/films/${id}`),
          api().patch(`/films/${id}`).send({}),
          api().delete(`/films/${id}`),
          api().get(`/halls/${id}`),
          api().delete(`/halls/${id}`),
          api().get(`/showings/${id}`),
          api().get(`/showings/${id}/seats`),
          api().get(`/showings/${id}/bookings`),
          api().post(`/showings/${id}/bookings`).send({ seats }),
          api().delete(`/bookings/${id}`),
          api().get(`/showings?filmId=${id}`),
        ]);
        for (const { status, body } of responses) {
          expect(status).toBe(400);
          expect(String(body.message)).toContain('ObjectId');
        }
      },
    );

    it('are strings, and internal fields stay hidden', async () => {
      const { film, hall, showing } = await createShowing();
      expect(film).toEqual({
        id: expect.stringMatching(OBJECT_ID),
        title: 'Film',
        durationMinutes: 90,
        releaseYear: 2000,
      });
      expect(hall).toEqual({
        id: expect.stringMatching(OBJECT_ID),
        name: 'Hall',
        rows: 3,
        seatsPerRow: 5,
      });
      expect(showing).toEqual({
        id: expect.stringMatching(OBJECT_ID),
        filmId: film.id,
        hallId: hall.id,
        startsAt: '2090-01-01T10:00:00.000Z',
        price: 12500,
      });
      await api().get(`/showings/${showing.id}`).expect(200, {
        id: showing.id,
        filmTitle: 'Film',
        hallName: 'Hall',
        startsAt: showing.startsAt,
        price: 12500,
      });
    });
  });

  describe('errors', () => {
    it('share one structure', async () => {
      const { body } = await api().get('/showings?page=0').expect(400);
      expect(body).toEqual({
        statusCode: 400,
        message: [expect.stringContaining('page')],
        error: 'Bad Request',
        path: '/showings?page=0',
        timestamp: expect.any(String),
      });
      const missing = await api().get('/nowhere').expect(404);
      expect(missing.body).toMatchObject({ statusCode: 404, path: '/nowhere' });
      const malformed = await api()
        .post('/films')
        .type('json')
        .send('{')
        .expect(400);
      expect(malformed.body.path).toBe('/films');
      const huge = await api()
        .post('/films')
        .send({ title: 'x'.repeat(200_000) })
        .expect(413);
      expect(huge.body).toMatchObject({ statusCode: 413, path: '/films' });
    });
  });

  describe('films', () => {
    it('patches only the passed fields', async () => {
      const film = await createFilm();
      const { body } = await api()
        .patch(`/films/${film.id}`)
        .send({ title: 'New' })
        .expect(200);
      expect(body).toEqual({ ...film, title: 'New' });
      await api().patch(`/films/${film.id}`).send({}).expect(200, body);
    });

    it.each([
      { title: null },
      { title: '  ' },
      { durationMinutes: '90' },
      { durationMinutes: 0 },
      { durationMinutes: 2147483648 },
      { id: 'x' },
    ])('rejects PATCH %j', async (patch) => {
      const film = await createFilm();
      await api().patch(`/films/${film.id}`).send(patch).expect(400);
      await api().get(`/films/${film.id}`).expect(200, film);
    });

    it('answers 404 for an unknown id', async () => {
      const id = UNKNOWN_ID;
      await api().get(`/films/${id}`).expect(404);
      await api().patch(`/films/${id}`).send({}).expect(404);
      await api().delete(`/films/${id}`).expect(404);
    });
  });

  describe('halls', () => {
    it('computes seats row by row', async () => {
      const hall = await createHall();
      const { body } = await api().get(`/halls/${hall.id}`).expect(200);
      expect(body.seats).toHaveLength(15);
      expect(body.seats[0]).toEqual({ row: 1, seat: 1 });
      expect(body.seats[5]).toEqual({ row: 2, seat: 1 });
      expect(body.seats[14]).toEqual({ row: 3, seat: 5 });
    });

    it('keeps names unique when requests race', async () => {
      const responses = await Promise.all(
        Array.from({ length: 5 }, () =>
          api().post('/halls').send({ name: 'Race', rows: 1, seatsPerRow: 1 }),
        ),
      );
      expect(responses.map((r) => r.status).sort((a, b) => a - b)).toEqual([
        201,
        ...Array(4).fill(409),
      ]);
    });

    it('answers 404 for an unknown id', async () => {
      await api().get(`/halls/${UNKNOWN_ID}`).expect(404);
      await api().delete(`/halls/${UNKNOWN_ID}`).expect(404);
    });

    it('keeps names unique and frees the name after deletion', async () => {
      const hall = await createHall('Red');
      const same = { name: ' Red ', rows: 1, seatsPerRow: 1 };
      await api().post('/halls').send(same).expect(409);
      await api().delete(`/halls/${hall.id}`).expect(204, {});
      await api().post('/halls').send(same).expect(201);
    });
  });

  describe('showings', () => {
    it('sorts by start time, then by id, and combines filters', async () => {
      const filmA = await createFilm('A');
      const filmB = await createFilm('B');
      const hall = await createHall();
      const add = (filmId: string, startsAt: string) =>
        postShowing({ filmId, hallId: hall.id, startsAt, price: 1 }).expect(
          201,
        );
      await add(filmA.id, '2090-01-02T10:00:00Z');
      for (let i = 0; i < 5; i++) await add(filmB.id, '2090-01-01T10:00:00Z');
      // 01:00 +02:00 — це ще попередня доба за UTC
      await add(filmA.id, '2090-01-02T01:00:00+02:00');
      await add(filmA.id, '2090-01-01T08:00:00');

      const { body: page } = await api().get('/showings').expect(200);
      const all = page.items;
      expect(page).toEqual({ items: all, total: 8, page: 1, limit: 20 });
      expect(all.map((s: any) => s.startsAt)).toEqual([
        '2090-01-01T08:00:00.000Z',
        ...Array(5).fill('2090-01-01T10:00:00.000Z'),
        '2090-01-01T23:00:00.000Z',
        '2090-01-02T10:00:00.000Z',
      ]);
      const sameTimeIds = all.slice(1, 6).map((s: any) => s.id);
      expect(sameTimeIds).toEqual(
        [...sameTimeIds].sort((a, b) => (a < b ? -1 : 1)),
      );
      expect(all[0]).toEqual({
        id: expect.any(String),
        filmTitle: 'A',
        hallName: 'Hall',
        startsAt: '2090-01-01T08:00:00.000Z',
        price: 1,
      });

      const count = async (query: string) =>
        (await api().get(`/showings?${query}`).expect(200)).body.total;
      expect(await count(`filmId=${filmA.id}`)).toBe(3);
      expect(await count('date=2090-01-01')).toBe(7);
      expect(await count(`filmId=${filmA.id}&date=2090-01-01`)).toBe(2);
      expect(await count(`filmId=${UNKNOWN_ID}`)).toBe(0);
      expect(await count('date=9999-12-31')).toBe(0);

      const ids = async (query: string) =>
        (await api().get(`/showings?${query}`).expect(200)).body.items.map(
          (s: any) => s.id,
        );
      const allIds = all.map((s: any) => s.id);
      expect(await ids('limit=3')).toEqual(allIds.slice(0, 3));
      expect(await ids('limit=3&page=3')).toEqual(allIds.slice(6));
      expect(await ids('sort=desc')).toEqual([
        allIds[7],
        allIds[6],
        ...sameTimeIds,
        allIds[0],
      ]);
      const { body: beyond } = await api()
        .get(`/showings?filmId=${filmA.id}&limit=2&page=9`)
        .expect(200);
      expect(beyond).toEqual({ items: [], total: 3, page: 9, limit: 2 });
    });

    it.each([
      'page=0',
      'page=-1',
      'page=1.5',
      'page=abc',
      'page=',
      'page=1e30',
      'limit=0',
      'limit=101',
      'limit=2.5',
      'limit=abc',
      'sort=up',
      'sort=ASC',
      'sort=',
      'offset=1',
    ])('rejects ?%s', async (query) => {
      await api().get(`/showings?${query}`).expect(400);
    });

    it.each([
      '01-01-2090',
      '2090-02-30',
      '0000-01-01',
      '2090-1-1',
      '',
      '2090-01-01T10:00',
    ])('rejects date "%s"', async (date) => {
      await api().get('/showings').query({ date }).expect(400);
    });

    it('skips far pages without an error', async () => {
      await createShowing();
      const { body } = await api()
        .get('/showings?page=2147483647&limit=100')
        .expect(200);
      expect(body).toMatchObject({ items: [], total: 1 });
    });

    it.each([
      ['filmId', 'abc', /filmId.*ObjectId/],
      ['hallId', 'abc', /hallId.*ObjectId/],
      ['filmId', UNKNOWN_ID, /Фільм/],
      ['hallId', UNKNOWN_ID, /Зал/],
      ['startsAt', '2020-01-01T00:00:00Z', /startsAt/],
      ['startsAt', '2090-02-30T00:00:00Z', /startsAt/],
      ['startsAt', '2090-W10-1', /startsAt/],
      ['startsAt', 3787000000000, /startsAt/],
      ['price', 0, /price/],
      ['price', 10.5, /price/],
      ['price', '100', /price/],
    ])('rejects %s = %s and names the reason', async (field, value, reason) => {
      const film = await createFilm();
      const hall = await createHall();
      const { body } = await postShowing({
        filmId: film.id,
        hallId: hall.id,
        startsAt: '2090-01-01T10:00:00Z',
        price: 100,
        [field]: value,
      }).expect(400);
      expect(String(body.message)).toMatch(reason);
    });

    it('blocks deletion of a used film and hall', async () => {
      const { film, hall } = await createShowing();
      await api().delete(`/films/${film.id}`).expect(409);
      await api().delete(`/halls/${hall.id}`).expect(409);
      await api().get(`/films/${film.id}`).expect(200);
      await api().get(`/halls/${hall.id}`).expect(200);
    });
  });

  describe('bookings', () => {
    const book = (showingId: string, seats: unknown) =>
      api().post(`/showings/${showingId}/bookings`).send({ seats });
    const bookedSeats = async (showingId: string) => {
      const { body } = await api()
        .get(`/showings/${showingId}/seats`)
        .expect(200);
      expect(body).toHaveLength(15);
      return body
        .filter((s: any) => s.isBooked)
        .map((s: any) => `${s.row}:${s.seat}`);
    };

    it('books, conflicts without a partial write, and frees seats', async () => {
      const { showing } = await createShowing();
      const seats = [
        { row: 1, seat: 4 },
        { row: 3, seat: 5 },
      ];
      const { body: booking } = await book(showing.id, seats).expect(201);
      expect(booking).toEqual({
        id: expect.any(String),
        showingId: showing.id,
        seats,
        totalPrice: 25000,
      });

      await book(showing.id, [{ row: 2, seat: 2 }, seats[0]]).expect(409);
      expect(await bookedSeats(showing.id)).toEqual(['1:4', '3:5']);
      const stored = await showingModel.findById(showing.id).orFail();
      expect(stored.bookings).toHaveLength(1);
      expect(
        stored.seats
          .filter((s) => s.bookingId)
          .map((s) => s.bookingId!.toString()),
      ).toEqual([booking.id, booking.id]);
      await api().get('/bookings').expect(200, [booking]);
      await api()
        .get(`/showings/${showing.id}/bookings`)
        .expect(200, [booking]);

      await api().delete(`/bookings/${booking.id}`).expect(204, {});
      await api().delete(`/bookings/${booking.id}`).expect(404);
      expect(await bookedSeats(showing.id)).toEqual([]);
      await book(showing.id, seats).expect(201);
    });

    it('sells a seat once when requests race', async () => {
      const { showing } = await createShowing();
      // Протилежний порядок місць спричинив би взаємне блокування транзакцій
      const seats = Array.from({ length: 5 }, (_, i) => ({
        row: 1,
        seat: i + 1,
      }));
      const responses = await Promise.all(
        Array.from({ length: 10 }, (_, i) =>
          book(showing.id, i % 2 ? seats : seats.toReversed()),
        ),
      );
      expect(responses.map((r) => r.status).sort((a, b) => a - b)).toEqual([
        201,
        ...Array(9).fill(409),
      ]);
      const conflict = responses.find((r) => r.status === 409)!;
      expect(conflict.body.message).toContain('ряд 1 місце 1');
      expect(conflict.text).not.toMatch(/bookingId|matchedCount/);
      const { bookings, seats: places } = await showingModel
        .findById(showing.id)
        .orFail();
      expect(bookings).toHaveLength(1);
      expect(places.filter((s) => s.bookingId)).toHaveLength(5);
    });

    it('never splits overlapping bookings that race', async () => {
      const { showing } = await createShowing();
      // Кожна пара сусідніх запитів претендує на спільне місце
      const responses = await Promise.all(
        Array.from({ length: 4 }, (_, i) =>
          book(showing.id, [
            { row: 2, seat: i + 1 },
            { row: 2, seat: i + 2 },
          ]),
        ),
      );
      const created = responses.filter((r) => r.status === 201);
      expect(created.length).toBeGreaterThan(0);
      expect(responses.every((r) => [201, 409].includes(r.status))).toBe(true);
      expect(await bookedSeats(showing.id)).toEqual(
        created
          .flatMap((r) => r.body.seats)
          .map((s: any) => `${s.row}:${s.seat}`)
          .sort(),
      );
    });

    it('cancels one booking and keeps the others', async () => {
      const { showing } = await createShowing();
      const first = await book(showing.id, [{ row: 1, seat: 1 }]).expect(201);
      const second = await book(showing.id, [{ row: 1, seat: 2 }]).expect(201);
      await api().get('/bookings').expect(200, [first.body, second.body]);
      await api().delete(`/bookings/${first.body.id}`).expect(204);
      expect(await bookedSeats(showing.id)).toEqual(['1:2']);
      await api().get('/bookings').expect(200, [second.body]);
    });

    it('books and frees a full row of the largest hall', async () => {
      const film = await createFilm();
      const { body: hall } = await api()
        .post('/halls')
        .send({ name: 'Max', rows: 100, seatsPerRow: 100 })
        .expect(201);
      const { body: showing } = await postShowing({
        filmId: film.id,
        hallId: hall.id,
        startsAt: '2090-01-01T10:00:00Z',
        price: 2147483647,
      }).expect(201);
      const seats = Array.from({ length: 100 }, (_, i) => ({
        row: 100,
        seat: i + 1,
      }));
      const { body } = await book(showing.id, seats).expect(201);
      expect(body.totalPrice).toBe(214748364700);
      await api().delete(`/bookings/${body.id}`).expect(204);
    });

    it('keeps bookings of different showings apart', async () => {
      const { film, hall, showing } = await createShowing();
      const { body: other } = await postShowing({
        filmId: film.id,
        hallId: hall.id,
        startsAt: '2090-01-02T10:00:00Z',
        price: 1,
      }).expect(201);
      await book(showing.id, [{ row: 1, seat: 1 }]).expect(201);
      expect(await bookedSeats(other.id)).toEqual([]);
      await book(other.id, [{ row: 1, seat: 1 }]).expect(201);
    });

    it.each([
      [undefined],
      [null],
      [{}],
      [[]],
      [[null]],
      [[1]],
      [['1:1']],
      [[[]]],
      [[[{ row: 1, seat: 1 }]]],
      [[{ row: 1 }]],
      [[{ row: '1', seat: 1 }]],
      [[{ row: 0, seat: 1 }]],
      [[{ row: 1, seat: -1 }]],
      [[{ row: 1.5, seat: 1 }]],
      [[{ row: 4, seat: 1 }]],
      [[{ row: 1, seat: 6 }]],
      [[{ row: 1, seat: 1, price: 0 }]],
      [
        [
          { row: 1, seat: 1 },
          { row: 1, seat: 1 },
        ],
      ],
    ])('rejects seats %j', async (seats) => {
      const { showing } = await createShowing();
      await book(showing.id, seats).expect(400);
      await api().get('/bookings').expect(200, []);
    });

    it('answers 404 for an unknown showing', async () => {
      await book(UNKNOWN_ID, [{ row: 1, seat: 1 }]).expect(404);
      await api().get(`/showings/${UNKNOWN_ID}`).expect(404);
      await api().get(`/showings/${UNKNOWN_ID}/seats`).expect(404);
      await api().get(`/showings/${UNKNOWN_ID}/bookings`).expect(404);
      await api().delete(`/bookings/${UNKNOWN_ID}`).expect(404);
    });
  });

  it('describes every route in the OpenAPI document', () => {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().build(),
    );
    expect(Object.keys(document.paths)).toHaveLength(10);
  });
});
