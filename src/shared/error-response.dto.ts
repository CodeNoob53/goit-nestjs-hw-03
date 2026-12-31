import { ApiProperty } from '@nestjs/swagger';

export class ErrorResponseDto {
  @ApiProperty({ example: 400 })
  statusCode: number;

  @ApiProperty({
    description: 'Причина помилки; для помилок валідації — масив причин',
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    example: ['price must not be less than 1'],
  })
  message: string | string[];

  @ApiProperty({ example: 'Bad Request' })
  error: string;

  @ApiProperty({ example: '/showings?page=0', description: 'Шлях запиту' })
  path: string;

  @ApiProperty({ format: 'date-time', example: '2030-05-20T18:30:00.000Z' })
  timestamp: string;
}
