import {
  BadRequestException,
  Injectable,
  type PipeTransform,
} from '@nestjs/common';
import { isMongoId } from 'class-validator';
import type { Types } from 'mongoose';

export const OBJECT_ID_FORMAT =
  'має бути ідентифікатором ObjectId: рядок із 24 шістнадцяткових символів';

/** Опис ідентифікатора для Swagger: спільний для полів і параметрів. */
export const objectIdSchema = {
  type: String,
  pattern: '^[0-9a-fA-F]{24}$',
  example: '665f1c2e8b3e4a1d9c0f1a01',
  description: 'ObjectId: 24 шістнадцяткові символи',
};

/** Поля документа разом з `_id`, якого немає в класі схеми. */
export type WithId<T> = T & { _id: Types.ObjectId };

/** Відхиляє некоректний `:id` з кодом 400 ще до звернення до бази. */
@Injectable()
export class ParseObjectIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    // Types.ObjectId.isValid приймає і будь-який рядок із 12 символів
    if (!isMongoId(value)) {
      throw new BadRequestException(`id ${OBJECT_ID_FORMAT}`);
    }
    return value;
  }
}
