import { ApiProperty, PickType } from '@nestjs/swagger';
import type { Film } from '../../films/schemas/film.schema.js';
import type { Hall } from '../../halls/schemas/hall.schema.js';
import type { WithId } from '../../shared/object-id.js';
import type { Showing } from '../schemas/showing.schema.js';
import { ShowingDto } from './showing.dto.js';

/** Посилання, розкриті через populate; null, якщо документа вже немає. */
export interface PopulatedRefs {
  film: Pick<Film, 'title'> | null;
  hall: Pick<Hall, 'name'> | null;
}

type PopulatedShowing = WithId<Pick<Showing, 'startsAt' | 'price'>> &
  PopulatedRefs;

/** Сеанс для читання: назви фільму й залу замість ідентифікаторів. */
export class ShowingDetailsDto extends PickType(ShowingDto, [
  'id',
  'startsAt',
  'price',
] as const) {
  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Тіні забутих предків',
  })
  filmTitle: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'Червона зала' })
  hallName: string | null;

  static from(showing: PopulatedShowing): ShowingDetailsDto {
    const dto = new ShowingDetailsDto();
    dto.id = showing._id.toString();
    dto.filmTitle = showing.film?.title ?? null;
    dto.hallName = showing.hall?.name ?? null;
    dto.startsAt = showing.startsAt;
    dto.price = showing.price;
    return dto;
  }
}
