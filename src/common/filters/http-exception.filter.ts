import { STATUS_CODES } from 'node:http';
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { ErrorResponseDto } from '../../shared/error-response.dto.js';

/**
 * Зводить усі помилки до структури ErrorResponseDto. Непередбачена помилка
 * потрапляє в лог, а клієнт отримує 500 без подробиць.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const { statusCode, message } = this.describe(exception);

    const body: ErrorResponseDto = {
      statusCode,
      message,
      error: STATUS_CODES[statusCode] ?? 'Error',
      path: request.originalUrl,
      timestamp: new Date().toISOString(),
    };
    response.status(statusCode).json(body);
  }

  private describe(
    exception: unknown,
  ): Pick<ErrorResponseDto, 'statusCode' | 'message'> {
    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      const message =
        typeof body === 'string'
          ? body
          : (body as { message?: string | string[] }).message;
      return {
        statusCode: exception.getStatus(),
        message: message ?? exception.message,
      };
    }
    // Помилки читання тіла (наприклад, 413) Express кидає повз HttpException
    if (exception instanceof Error && 'expose' in exception) {
      const { expose, statusCode } = exception as Error & {
        expose: unknown;
        statusCode?: unknown;
      };
      if (expose === true && typeof statusCode === 'number') {
        return { statusCode, message: exception.message };
      }
    }
    this.logger.error(exception);
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Внутрішня помилка сервера',
    };
  }
}
