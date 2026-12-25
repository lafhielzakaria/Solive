import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import mongoose from 'mongoose';
import { randomBytes, scrypt as scryptCallback } from 'node:crypto';
import { promisify } from 'node:util';

if (existsSync('.env')) loadEnvFile('.env');

const scrypt = promisify(scryptCallback);
const mongoUri =
  process.env.MONGODB_URI ??
  'mongodb://admin:password123@localhost:27018/mydatabase?authSource=admin';

const name = process.env.ADMIN_NAME ?? 'Solive Administrator';
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

if (!email || !password) {
  throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD before running the seed.');
}
if (password.length < 12) {
  throw new Error('ADMIN_PASSWORD must contain at least 12 characters.');
}

const salt = randomBytes(16).toString('hex');
const hash = (await scrypt(password, salt, 64)).toString('hex');
const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    role: { type: String, enum: ['admin', 'CONDUCTOR', 'SiteManager'], required: true },
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true },
);

try {
  await mongoose.connect(mongoUri);
  const User = mongoose.models.User ?? mongoose.model('User', UserSchema);
  await User.findOneAndUpdate(
    { email },
    { $set: { name, email, role: 'admin', passwordHash: `${salt}:${hash}` } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
  );
  console.log(`Admin account seeded: ${email}`);
} finally {
  await mongoose.disconnect();
}
