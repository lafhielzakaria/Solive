import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectModel } from '@nestjs/mongoose';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { Model } from 'mongoose';
import { User, UserDocument } from '../../schemas/User/user.js';
import { UserRole } from '../../schemas/User/userRole.js';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';

interface JwtPayload {
  sub: string;
  exp: number;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @InjectModel(User.name)
    private readonly usersModel: Model<UserDocument>,
  ) {}

  async canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<{
      headers: { authorization?: string };
      user?: { _id: string; name: string; email: string; role: UserRole };
    }>();

    const authorization = request.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Bearer token is required');
    }

    const token = authorization.slice(7);
    const [header, payload, signature, extra] = token.split('.');
    if (!header || !payload || !signature || extra) {
      throw new UnauthorizedException('Invalid token');
    }

    const secret = process.env.JWT_SECRET;
    if (!secret || Buffer.byteLength(secret) < 32) {
      throw new Error('JWT_SECRET must contain at least 32 bytes');
    }

    const expected = createHmac('sha256', secret)
      .update(`${header}.${payload}`)
      .digest();
    let actual: Buffer;
    try {
      actual = Buffer.from(signature, 'base64url');
    } catch {
      throw new UnauthorizedException('Invalid token');
    }

    if (
      actual.length !== expected.length ||
      !timingSafeEqual(actual, expected)
    ) {
      throw new UnauthorizedException('Invalid token');
    }

    let claims: JwtPayload;
    try {
      const decodedHeader = JSON.parse(
        Buffer.from(header, 'base64url').toString('utf8'),
      ) as { alg?: string; typ?: string };
      claims = JSON.parse(
        Buffer.from(payload, 'base64url').toString('utf8'),
      ) as JwtPayload;
      if (
        decodedHeader.alg !== 'HS256' ||
        !claims.sub ||
        !Number.isInteger(claims.exp) ||
        claims.exp <= Math.floor(Date.now() / 1000)
      ) {
        throw new Error('Invalid claims');
      }
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    const user = await this.usersModel.findById(claims.sub).exec();
    if (!user) throw new UnauthorizedException('User no longer exists');

    request.user = {
      _id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };

    return true;
  }
}
