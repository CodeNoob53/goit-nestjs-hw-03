import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../shared/error-response.dto.js';
import { objectIdSchema, ParseObjectIdPipe } from '../shared/object-id.js';
import { CreateShowingDto } from './dto/create-showing.dto.js';
import { FindShowingsQueryDto } from './dto/find-showings-query.dto.js';
import { ShowingDetailsDto } from './dto/showing-details.dto.js';
import { ShowingsPageDto } from './dto/showings-page.dto.js';
import { ShowingDto } from './dto/showing.dto.js';
import { ShowingsService } from './showings.service.js';

@ApiTags('showings')
@Controller('showings')
export class ShowingsController {
  constructor(private readonly showingsService: ShowingsService) {}

  @Post()
  @ApiOperation({ summary: 'Поставити сеанс у розклад' })
  @ApiCreatedResponse({ type: ShowingDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'Фільму або залу не існує, startsAt некоректний чи в минулому, price не є цілим додатним',
  })
  create(@Body() createShowingDto: CreateShowingDto): Promise<ShowingDto> {
    return this.showingsService.create(createShowingDto);
  }

  @Get()
  @ApiOperation({
    summary: 'Отримати сторінку розкладу з фільтрами й сортуванням',
  })
  @ApiOkResponse({
    type: ShowingsPageDto,
    description: 'Сеанси за часом початку, з однаковим часом — за id',
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'Параметр не відповідає формату або виходить за допустимі межі',
  })
  findAll(@Query() query: FindShowingsQueryDto): Promise<ShowingsPageDto> {
    return this.showingsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Отримати сеанс за id' })
  @ApiParam({ name: 'id', ...objectIdSchema })
  @ApiOkResponse({ type: ShowingDetailsDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Некоректний формат ідентифікатора',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Сеанс не знайдено',
  })
  findOne(
    @Param('id', ParseObjectIdPipe) id: string,
  ): Promise<ShowingDetailsDto> {
    return this.showingsService.findOne(id);
  }
}
