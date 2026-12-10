import { Prisma } from '@prisma/client';
import { NextFunction, Request, RequestHandler, Response } from 'express';
import { ZodError } from 'zod';
import { ApiErrorResponse, ApiValidationError } from '../types/api';
import { formatZodErrors } from './validate';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly errors?: ApiValidationError[];

  constructor(
    statusCode: number,
    code: string,
    message: string,
    errors?: ApiValidationError[]
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.errors = errors;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function notFoundHandler(req: Request, res: Response): void {
  const payload: ApiErrorResponse = {
    success: false,
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan`,
    code: 'ROUTE_NOT_FOUND',
  };
  res.status(404).json(payload);
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    const payload: ApiErrorResponse = {
      success: false,
      message: err.message,
      code: err.code,
      ...(err.errors ? { errors: err.errors } : {}),
    };
    res.status(err.statusCode).json(payload);
    return;
  }

  if (err instanceof ZodError) {
    const errors = formatZodErrors(err);
    const payload: ApiErrorResponse = {
      success: false,
      message: errors[0]?.message || 'Validasi input gagal',
      code: 'VALIDATION_ERROR',
      errors,
    };
    res.status(400).json(payload);
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const payload: ApiErrorResponse = {
        success: false,
        message: 'Data yang sama sudah terdaftar di database',
        code: 'DUPLICATE_ENTRY',
      };
      res.status(409).json(payload);
      return;
    }

    if (err.code === 'P2025') {
      const payload: ApiErrorResponse = {
        success: false,
        message: 'Data yang diminta tidak ditemukan',
        code: 'NOT_FOUND',
      };
      res.status(404).json(payload);
      return;
    }

    if (err.code === 'P2003') {
      const payload: ApiErrorResponse = {
        success: false,
        message: 'Referensi relasi data tidak valid',
        code: 'INVALID_REFERENCE',
      };
      res.status(400).json(payload);
      return;
    }
  }

  console.error('Unhandled error:', err);
  const payload: ApiErrorResponse = {
    success: false,
    message: 'Terjadi kesalahan internal pada server',
    code: 'INTERNAL_SERVER_ERROR',
  };
  res.status(500).json(payload);
}
