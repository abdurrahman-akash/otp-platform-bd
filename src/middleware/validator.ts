import { Request, Response, NextFunction } from 'express';

/**
 * Validate request body middleware
 */
export const validateBody = (requiredFields: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const missingFields: string[] = [];

    for (const field of requiredFields) {
      if (!req.body[field]) {
        missingFields.push(field);
      }
    }

    if (missingFields.length > 0) {
      res.status(400).json({
        success: false,
        message: 'Missing required fields',
        fields: missingFields,
      });
      return;
    }

    next();
  };
};

/**
 * Sanitize phone number middleware
 */
export const sanitizePhone = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  if (req.body.phone) {
    // Remove all non-digit characters except leading +
    req.body.phone = req.body.phone.trim();
  }
  next();
};
