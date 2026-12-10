import multer from 'multer';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { sniffImageType } from '../utils/image.js';

const ALLOWED = new Set(['image/png', 'image/jpeg', 'image/webp']);

export const uploadImage = multer({
  storage: multer.memoryStorage(), // diskka yozilmaydi: xavfsizroq
  limits: { fileSize: env.MAX_IMAGE_MB * 1024 * 1024, files: 1, fields: 10 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED.has(file.mimetype)) return cb(new ApiError(415, 'Faqat PNG, JPG, JPEG yoki WEBP rasm yuboring', 'BAD_IMAGE_TYPE'));
    cb(null, true);
  },
}).single('image');

export function verifyImage(req, res, next) {
  if (!req.file) return next(new ApiError(400, 'Rasm yuborilmadi (maydon nomi: "image")', 'NO_IMAGE'));
  const type = sniffImageType(req.file.buffer);
  if (!type) return next(new ApiError(415, 'Fayl haqiqiy PNG/JPG/WEBP rasm emas', 'BAD_IMAGE'));
  req.file.detectedType = type;
  next();
}
