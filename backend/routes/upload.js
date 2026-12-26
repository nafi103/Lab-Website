import express from 'express';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 4 * 1024 * 1024, // 4MB cap (Vercel serverless friendly)
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file type. Allowed: JPG, PNG, WEBP, GIF, and PDF.'));
    }
  },
});

function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

// GET /api/upload/status - Check whether cloud upload is configured
router.get('/status', requireAuth, (_req, res) => {
  res.json({
    configured: isCloudinaryConfigured(),
    maxSizeMB: 4,
    allowedTypes: Array.from(ALLOWED_MIME_TYPES),
  });
});

// POST /api/upload - Protected file upload to Cloudinary
router.post('/', requireAuth, (req, res, next) => {
  if (!isCloudinaryConfigured()) {
    return res.status(501).json({
      message:
        'Cloud media upload is not configured yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to your environment, or paste an external file URL directly.',
    });
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });

  upload.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ message: err.message || 'File upload error' });
    }
    if (!req.file) {
      return res.status(400).json({ message: 'No file provided' });
    }

    const folder = req.body.folder ? `lab-website/${req.body.folder.replace(/[^a-z0-9_-]/gi, '')}` : 'lab-website/uploads';
    const resourceType = req.file.mimetype === 'application/pdf' ? 'raw' : 'image';

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
      },
      (uploadError, result) => {
        if (uploadError) {
          return next(uploadError);
        }
        return res.status(201).json({
          url: result.secure_url,
          publicId: result.public_id,
          resourceType: result.resource_type,
        });
      }
    );

    uploadStream.end(req.file.buffer);
  });
});

export default router;
