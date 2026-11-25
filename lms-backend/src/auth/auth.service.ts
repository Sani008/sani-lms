import { Injectable, UnauthorizedException } from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma.service';

const JWT_SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'dev-only-secret');

export interface AuthUserPayload {
  id: string;
  name: string;
  role: 'siswa' | 'guru' | 'admin';
  identifier: string;
  className?: string | null;
  major?: string | null;
  subjects?: string | null;
}

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  signToken(payload: AuthUserPayload): string {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const body = Buffer.from(
      JSON.stringify({
        ...payload,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 60 * 60 * 12,
      }),
    ).toString('base64url');
    const signature = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(`${header}.${body}`)
      .digest('base64url');
    return `${header}.${body}.${signature}`;
  }

  verifyToken(token: string): AuthUserPayload {
    const parts = token.split('.');
    if (parts.length !== 3) throw new UnauthorizedException('Format token tidak valid');

    const [header, body, signature] = parts;
    const expectedSig = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(`${header}.${body}`)
      .digest('base64url');

    if (signature !== expectedSig) {
      throw new UnauthorizedException('Signature token tidak sah');
    }

    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) {
      throw new UnauthorizedException('Sesi login telah berakhir');
    }

    return decoded;
  }

  verifyPortalToken(token: string): string {
    const secret = process.env.PORTAL_SSO_SECRET;
    if (!secret) throw new UnauthorizedException('SSO portal belum dikonfigurasi');
    const [body, sig] = (token || '').split('.');
    if (!body || !sig) throw new UnauthorizedException('Token portal tidak valid');
    const expected = crypto.createHmac('sha256', secret).update(body).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      throw new UnauthorizedException('Tanda tangan token portal tidak sah');
    }
    let data: { identifier?: string; iat?: number; exp?: number };
    try {
      data = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    } catch {
      throw new UnauthorizedException('Isi token portal tidak valid');
    }
    const now = Math.floor(Date.now() / 1000);
    if (!data.identifier || !data.exp || data.exp < now || data.exp - (data.iat ?? now) > 120) {
      throw new UnauthorizedException('Token portal kedaluwarsa atau tidak valid');
    }
    return String(data.identifier);
  }

  async loginByPortalToken(token: string) {
    return this.loginByIdentifier(this.verifyPortalToken(token));
  }

  async loginByIdentifier(identifierInput: string) {
    const query = (identifierInput || '').trim();
    if (!query) {
      throw new UnauthorizedException('NIS / NIP wajib diisi');
    }

    const user = await this.prisma.lmsUser.findFirst({
      where: {
        OR: [{ identifier: query }, { username: query }],
      },
    });

    if (!user) {
      throw new UnauthorizedException(`NIS/NIP "${query}" tidak terdaftar di database sekolah`);
    }

    const payload: AuthUserPayload = {
      id: user.identifier,
      name: user.name,
      role: user.role as 'siswa' | 'guru' | 'admin',
      identifier: user.identifier,
      className: user.className,
      major: user.major,
      subjects: user.subjects,
    };

    const accessToken = this.signToken(payload);
    return {
      message: `Selamat datang, ${user.name}`,
      accessToken,
      user: payload,
    };
  }
}
