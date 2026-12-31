import { ApiProperty, PickType } from '@nestjs/swagger';
import { Showing } from '../entities/showing.entity.js';

/** Сеанс для читання: назви фільму й залу замість ідентифікаторів. */
export class ShowingDetailsDto extends PickType(Showing, [
  'id',
  'startsAt',
  'price',
] as const) {
  @ApiProperty({ example: 'Тіні забутих предків' })
  filmTitle: string;

  @ApiProperty({ example: 'Червона зала' })
  hallName: string;
}
