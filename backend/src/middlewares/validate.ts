import { NextFunction, Request, Response } from 'express';
import { ZodError, ZodTypeAny } from 'zod';
import { ApiValidationError } from '../types/api';

interface ValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

export function formatZodErrors(err: ZodError): ApiValidationError[] {
  return err.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join('.') : 'root',
    message: issue.message,
  }));
}

export function validate(schemas: ValidationSchemas) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const collectedErrors: ApiValidationError[] = [];

    if (schemas.params) {
      const parsedParams = schemas.params.safeParse(req.params);
      if (!parsedParams.success) {
        collectedErrors.push(...formatZodErrors(parsedParams.error));
      } else {
        req.params = parsedParams.data as Request['params'];
      }
    }

    if (schemas.query) {
      const parsedQuery = schemas.query.safeParse(req.query);
      if (!parsedQuery.success) {
        collectedErrors.push(...formatZodErrors(parsedQuery.error));
      } else {
        req.query = parsedQuery.data as Request['query'];
      }
    }

    if (schemas.body) {
      const parsedBody = schemas.body.safeParse(req.body);
      if (!parsedBody.success) {
        collectedErrors.push(...formatZodErrors(parsedBody.error));
      } else {
        req.body = parsedBody.data;
      }
    }

    if (collectedErrors.length > 0) {
      res.status(400).json({
        success: false,
        message: collectedErrors[0]?.message || 'Data input tidak valid',
        code: 'VALIDATION_ERROR',
        errors: collectedErrors,
      });
      return;
    }

    next();
  };
}
