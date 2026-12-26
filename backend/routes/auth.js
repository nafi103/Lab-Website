import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import Admin from '../models/Admin.js';
import {
  requireAuth,
  requireRole,
  signAdminToken,
  setAuthCookie,
  clearAuthCookie,
} from '../middleware/auth.js';
import { validateBody, validateObjectId } from '../middleware/validate.js';

const router = express.Router();

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

const createUserSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['superadmin', 'editor']).default('editor'),
});

const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  role: z.enum(['superadmin', 'editor']).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(8, 'Password must be at least 8 characters').optional(),
});

function formatAdmin(admin) {
  return {
    _id: admin._id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
    isActive: admin.isActive,
    lastLoginAt: admin.lastLoginAt,
    createdAt: admin.createdAt,
  };
}

// POST /api/auth/login
router.post('/login', validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.validatedBody;
    const admin = await Admin.findOne({ email: email.toLowerCase() }).select('+passwordHash');

    if (!admin || !admin.isActive) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isValid = await bcrypt.compare(password, admin.passwordHash);
    if (!isValid) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    admin.lastLoginAt = new Date();
    await admin.save();

    const token = signAdminToken(admin);
    setAuthCookie(res, token);

    res.json({
      user: formatAdmin(admin),
      token,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  clearAuthCookie(res);
  res.json({ message: 'Logged out successfully' });
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: formatAdmin(req.admin) });
});

// PUT /api/auth/password
router.put('/password', requireAuth, validateBody(changePasswordSchema), async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.validatedBody;
    const admin = await Admin.findById(req.admin._id).select('+passwordHash');

    const isMatch = await bcrypt.compare(currentPassword, admin.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    admin.passwordHash = await bcrypt.hash(newPassword, 12);
    await admin.save();

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    next(error);
  }
});

// GET /api/auth/users (superadmin only)
router.get('/users', requireAuth, requireRole('superadmin'), async (req, res, next) => {
  try {
    const users = await Admin.find().sort({ createdAt: -1 });
    res.json(users.map(formatAdmin));
  } catch (error) {
    next(error);
  }
});

// POST /api/auth/users (superadmin only)
router.post(
  '/users',
  requireAuth,
  requireRole('superadmin'),
  validateBody(createUserSchema),
  async (req, res, next) => {
    try {
      const { name, email, password, role } = req.validatedBody;
      const existing = await Admin.findOne({ email: email.toLowerCase() });
      if (existing) {
        return res.status(409).json({ message: 'An admin account with this email already exists' });
      }

      const passwordHash = await bcrypt.hash(password, 12);
      const created = await Admin.create({
        name,
        email: email.toLowerCase(),
        passwordHash,
        role,
        isActive: true,
      });

      res.status(201).json(formatAdmin(created));
    } catch (error) {
      next(error);
    }
  }
);

// PATCH /api/auth/users/:id (superadmin only)
router.patch(
  '/users/:id',
  requireAuth,
  requireRole('superadmin'),
  validateObjectId('id'),
  validateBody(updateUserSchema),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const updates = { ...req.validatedBody };

      if (id === req.admin._id.toString() && updates.isActive === false) {
        return res.status(400).json({ message: 'You cannot deactivate your own account' });
      }
      if (id === req.admin._id.toString() && updates.role && updates.role !== 'superadmin') {
        return res.status(400).json({ message: 'You cannot demote your own superadmin role' });
      }

      if (updates.password) {
        updates.passwordHash = await bcrypt.hash(updates.password, 12);
        delete updates.password;
      }

      const updated = await Admin.findByIdAndUpdate(id, updates, {
        new: true,
        runValidators: true,
      });

      if (!updated) {
        return res.status(404).json({ message: 'Admin user not found' });
      }

      res.json(formatAdmin(updated));
    } catch (error) {
      next(error);
    }
  }
);

// DELETE /api/auth/users/:id (superadmin only)
router.delete(
  '/users/:id',
  requireAuth,
  requireRole('superadmin'),
  validateObjectId('id'),
  async (req, res, next) => {
    try {
      if (req.params.id === req.admin._id.toString()) {
        return res.status(400).json({ message: 'You cannot delete your own account' });
      }

      const deleted = await Admin.findByIdAndDelete(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: 'Admin user not found' });
      }

      res.json({ message: 'Admin user deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
