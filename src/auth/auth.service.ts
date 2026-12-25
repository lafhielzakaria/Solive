import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createHmac, scrypt as scryptCallback, scryptSync, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Model } from 'mongoose';
import { User, UserDocument } from '../schemas/User/user.js';

const scrypt = promisify(scryptCallback);
const DUMMY_PASSWORD_HASH = `solive-dummy-salt:${scryptSync('not-a-real-password', 'solive-dummy-salt', 64).toString('hex')}`;

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name)
    private readonly usersModel: Model<UserDocument>,
  ) {}

  async login(email: string, password: string) {
    const user = await this.usersModel
      .findOne({ email: email.trim().toLowerCase() })
      .select('+passwordHash')
      .exec();

    const valid = await this.verifyPassword(
      password,
      user?.passwordHash ?? DUMMY_PASSWORD_HASH,
    );

    if (!user || !valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const secret = process.env.JWT_SECRET;
    if (!secret || Buffer.byteLength(secret) < 32) {
      throw new Error('JWT_SECRET must contain at least 32 bytes');
    }

    const now = Math.floor(Date.now() / 1000);
    const header = this.base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = this.base64Url(
      JSON.stringify({
        sub: user._id.toString(),
        iat: now,
        exp: now + 60 * 60,
      }),
    );
    const unsignedToken = `${header}.${payload}`;
    const signature = createHmac('sha256', secret)
      .update(unsignedToken)
      .digest('base64url');

    return {
      accessToken: `${unsignedToken}.${signature}`,
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  private async verifyPassword(password: string, storedHash?: string) {
    if (!storedHash) return false;

    const [salt, hash] = storedHash.split(':');
    if (!salt || !hash) return false;

    const derivedKey = (await scrypt(password, salt, 64)) as Buffer;
    const storedKey = Buffer.from(hash, 'hex');

    return (
      storedKey.length === derivedKey.length &&
      timingSafeEqual(storedKey, derivedKey)
    );
  }

  private base64Url(value: string) {
    return Buffer.from(value).toString('base64url');
  }
}
