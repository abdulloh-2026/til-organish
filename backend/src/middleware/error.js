import { ZodError } from 'zod';
import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';

export function notFound(req, res, next) {
  next(new ApiError(404, `Yo'l topilmadi: ${req.method} ${req.originalUrl}`, 'NOT_FOUND'));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message || 'Server xatosi';
  let code = err.code || 'SERVER_ERROR';
  let details = err.details;

  if (err instanceof ZodError) {
    status = 400;
    code = 'VALIDATION_ERROR';
    details = err.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    message = details.map((d) => (d.field ? `${d.field}: ${d.message}` : d.message)).join('; ');
  } else if (err instanceof multer.MulterError) {
    status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    code = err.code;
    message =
      err.code === 'LIMIT_FILE_SIZE' ? `Rasm hajmi ${env.MAX_IMAGE_MB} MB dan oshmasligi kerak` : `Fayl xatosi: ${err.message}`;
  } else if (err.name === 'CastError') {
    status = 400;
    code = 'BAD_ID';
    message = 'Noto‘g‘ri identifikator';
  } else if (err.code === 11000) {
    status = 409;
    code = 'DUPLICATE';
    message = 'Bunday yozuv allaqachon mavjud';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    code = 'BAD_JSON';
    message = 'So‘rov JSON formati noto‘g‘ri';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    code = 'TOO_LARGE';
    message = 'So‘rov hajmi juda katta';
  }

  if (status >= 500) console.error('❌', err);
  res.status(status).json({
    success: false,
    code,
    message: status >= 500 && env.IS_PROD ? 'Serverda kutilmagan xato yuz berdi' : message,
    ...(details ? { details } : {}),
  });
}
