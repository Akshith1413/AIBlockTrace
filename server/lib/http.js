export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}

export const asyncHandler = (handler) => async (req, res, next) => {
  try {
    await handler(req, res, next);
  } catch (error) {
    next(error);
  }
};

export function notFound(req, res) {
  res.status(404).json({
    error: {
      message: `Route not found: ${req.method} ${req.originalUrl}`
    }
  });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    next(error);
    return;
  }

  const status = error.status || (error.name === 'ZodError' ? 400 : 500);
  const payload = {
    error: {
      message: error.name === 'ZodError'
        ? 'Request validation failed.'
        : status === 500
          ? 'Internal server error'
          : error.message
    }
  };

  if (error.details) {
    payload.error.details = error.details;
  } else if (error.name === 'ZodError') {
    payload.error.details = error.issues;
  }

  if (process.env.NODE_ENV !== 'production' && status === 500) {
    payload.error.details = error.message;
  }

  res.status(status).json(payload);
}
