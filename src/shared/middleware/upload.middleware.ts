import multer from 'multer';
import { Request } from 'express';
import multerS3 from 'multer-s3';
import { S3Client } from '@aws-sdk/client-s3';
import spacesClient, { SPACES_CONFIG } from '../../lib/spaces.js';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

// File filter to accept only images
const imageFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp)'));
  }
};

// Check if DigitalOcean Spaces is configured
const isSpacesConfigured = () => {
  return !!(
    process.env.DO_SPACES_KEY &&
    process.env.DO_SPACES_SECRET &&
    process.env.DO_SPACES_BUCKET
  );
};

// DigitalOcean Spaces upload configuration
const spacesStorage = multerS3({
  s3: spacesClient as S3Client,
  bucket: SPACES_CONFIG.bucket,
  acl: SPACES_CONFIG.acl,
  contentType: multerS3.AUTO_CONTENT_TYPE,
  key: (req: Request, file: Express.Multer.File, cb) => {
    const folder = 'uploads';
    const filename = `${folder}/${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, filename);
  },
  metadata: (req: Request, file: Express.Multer.File, cb) => {
    cb(null, {
      fieldName: file.fieldname,
      originalName: file.originalname,
    });
  },
});

// Local disk storage configuration (fallback)
const diskStorage = multer.diskStorage({
  destination: (req: Request, file: Express.Multer.File, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req: Request, file: Express.Multer.File, cb) => {
    const filename = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, filename);
  },
});

// Choose storage based on configuration
const storage = isSpacesConfigured() ? spacesStorage : diskStorage;

// Single image upload
export const uploadSingle = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
  fileFilter: imageFilter,
}).single('image');

// Multiple images upload (max 5)
export const uploadMultiple = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB per file
    files: 5, // Maximum 5 files
  },
  fileFilter: imageFilter,
}).array('images', 5);

// Avatar upload (smaller size limit)
export const uploadAvatar = multer({
  storage,
  limits: {
    fileSize: 2 * 1024 * 1024, // 2MB
  },
  fileFilter: imageFilter,
}).single('avatar');

// Helper function to get file URL
export const getFileUrl = (file: Express.Multer.File & { location?: string; key?: string }): string => {
  if (isSpacesConfigured()) {
    // If using Spaces, return the location or construct URL
    if (file.location) {
      return file.location;
    }
    // Construct URL if location is not available
    if (file.key) {
      const endpoint = process.env.DO_SPACES_ENDPOINT || 'https://nyc3.digitaloceanspaces.com';
      const bucket = SPACES_CONFIG.bucket;
      return `${endpoint}/${bucket}/${file.key}`;
    }
  }
  // If using local storage, return relative path
  return `/uploads/${file.filename}`;
};
