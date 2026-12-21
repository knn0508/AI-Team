import { ERROR_MESSAGES_AZ, type ApiErrorDetail, type AppErrorCode } from '@eduquest/shared';

export class AppError extends Error {
  public readonly code: AppErrorCode;
  public readonly statusCode: number;
  public readonly messageAz: string;
  public readonly details?: ApiErrorDetail[];

  constructor(
    code: AppErrorCode,
    statusCode: number,
    messageAz?: string,
    details?: ApiErrorDetail[]
  ) {
    const resolvedMessage = messageAz ?? ERROR_MESSAGES_AZ[code];
    super(resolvedMessage);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode;
    this.messageAz = resolvedMessage;
    this.details = details;
  }
}
