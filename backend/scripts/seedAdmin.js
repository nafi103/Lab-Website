import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Admin from '../models/Admin.js';

dotenv.config();

async function seedAdmin() {
  const name = process.env.ADMIN_SEED_NAME || 'Lab Administrator';
  const email = (process.env.ADMIN_SEED_EMAIL || 'admin@researchlab.edu').toLowerCase().trim();
  const password = process.env.ADMIN_SEED_PASSWORD || 'ChangeMe123!';

  if (password.length < 8) {
    console.error('ADMIN_SEED_PASSWORD must be at least 8 characters long.');
    process.exit(1);
  }

  try {
    await connectDB();

    const existing = await Admin.findOne({ email });
    if (existing) {
      console.log(`Admin account already exists for ${email} (role: ${existing.role}).`);
      await mongoose.disconnect();
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const created = await Admin.create({
      name,
      email,
      passwordHash,
      role: 'superadmin',
      isActive: true,
    });

    console.log('Super Admin created successfully:');
    console.log(`  Name:  ${created.name}`);
    console.log(`  Email: ${created.email}`);
    console.log(`  Role:  ${created.role}`);
    if (password === 'ChangeMe123!') {
      console.warn('  Warning: Using default password. Change it immediately after logging in!');
    }

    await mongoose.disconnect();
  } catch (error) {
    console.error('Failed to seed admin:', error);
    process.exit(1);
  }
}

seedAdmin();
