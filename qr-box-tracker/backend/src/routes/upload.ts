import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { authenticate, AuthenticatedRequest } from '../utils/auth-simple';
import { asyncHandler, createError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = process.env.UPLOAD_PATH || './uploads';
    let subDir = 'misc';
    
    if (file.fieldname === 'photo') subDir = 'photos';
    if (file.fieldname === 'signature') subDir = 'signatures';
    if (file.fieldname === 'qrCode') subDir = 'qr-codes';
    
    const fullPath = path.join(uploadPath, subDir);
    
    // Create directory if it doesn't exist
    if (!fs.existsSync(fullPath)) {
      fs.mkdirSync(fullPath, { recursive: true });
    }
    
    cb(null, fullPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedTypes = (process.env.ALLOWED_FILE_TYPES || 'image/jpeg,image/png,image/gif,image/webp').split(',');
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`File type ${file.mimetype} not allowed`));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || '5242880') // 5MB default
  }
});

// POST /api/upload/photo - Upload delivery photo
router.post('/photo', authenticate, upload.single('photo'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  if (!req.file) {
    throw createError('No file uploaded', 400, 'NO_FILE');
  }

  const relativePath = path.join('photos', req.file.filename);
  
  logger.info(`Photo uploaded: ${req.file.filename} by ${req.user!.username}`);

  res.json({
    success: true,
    data: {
      filename: req.file.filename,
      originalName: req.file.originalname,
      path: relativePath,
      size: req.file.size,
      mimetype: req.file.mimetype,
      url: `/uploads/${relativePath}`
    },
    message: 'Photo uploaded successfully'
  });
}));

// POST /api/upload/signature - Upload signature
router.post('/signature', authenticate, upload.single('signature'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  if (!req.file) {
    throw createError('No file uploaded', 400, 'NO_FILE');
  }

  const relativePath = path.join('signatures', req.file.filename);
  
  logger.info(`Signature uploaded: ${req.file.filename} by ${req.user!.username}`);

  res.json({
    success: true,
    data: {
      filename: req.file.filename,
      originalName: req.file.originalname,
      path: relativePath,
      size: req.file.size,
      mimetype: req.file.mimetype,
      url: `/uploads/${relativePath}`
    },
    message: 'Signature uploaded successfully'
  });
}));

export default router;
