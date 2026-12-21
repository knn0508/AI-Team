import { ERROR_MESSAGES_AZ, type ApiErrorResponse } from '@eduquest/shared';
import type { FastifyInstance } from 'fastify';
import { ZodError } from 'zod';
import { AppError } from '../errors/app-error.js';

export function registerErrorHandler(app: FastifyInstance): void {
  app.setNotFoundHandler((request, reply) => {
    const payload: ApiErrorResponse = {
      ok: false,
      error: {
        code: 'ERR_NOT_FOUND',
        messageAz: `Marşrut tapılmadı: ${request.method} ${request.url}`,
        requestId: request.id,
      },
    };
    reply.status(404).send(payload);
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError) {
      const payload: ApiErrorResponse = {
        ok: false,
        error: {
          code: 'ERR_VALIDATION',
          messageAz: ERROR_MESSAGES_AZ.ERR_VALIDATION,
          details: error.issues.map((issue) => ({
            field: issue.path.join('.'),
            messageAz: issue.message,
          })),
          requestId: request.id,
        },
      };
      reply.status(400).send(payload);
      return;
    }

    if (error instanceof AppError) {
      const payload: ApiErrorResponse = {
        ok: false,
        error: {
          code: error.code,
          messageAz: error.messageAz,
          details: error.details,
          requestId: request.id,
        },
      };
      reply.status(error.statusCode).send(payload);
      return;
    }

    request.log.error({ err: error, requestId: request.id }, 'Unhandled API error');

    const payload: ApiErrorResponse = {
      ok: false,
      error: {
        code: 'ERR_INTERNAL',
        messageAz: ERROR_MESSAGES_AZ.ERR_INTERNAL,
        requestId: request.id,
      },
    };
    reply.status(500).send(payload);
  });
}
