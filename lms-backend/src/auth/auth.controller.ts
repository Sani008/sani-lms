import { Body, Controller, ForbiddenException, Get, Post, Req, Res } from '@nestjs/common';
import type { Response, Request } from 'express';
import { Public } from './auth.decorators';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  private setSessionCookie(res: Response, token: string) {
    res.cookie('kelasku_token', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.COOKIE_SECURE === 'true',
      maxAge: 12 * 60 * 60 * 1000,
    });
  }

  // Login langsung via NIS/NIP (tanpa password). Dimatikan di production kecuali ALLOW_DIRECT_LOGIN=true.
  @Public()
  @Post('login')
  async login(
    @Body() body: { nis?: string; nip?: string; identifier?: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DIRECT_LOGIN !== 'true') {
      throw new ForbiddenException('Login langsung dinonaktifkan. Silakan masuk lewat portal.');
    }
    const idValue = body.identifier || body.nis || body.nip || '';
    const result = await this.authService.loginByIdentifier(idValue);
    this.setSessionCookie(res, result.accessToken);
    return result;
  }

  // Login lewat portal: token bertanda tangan HMAC dari portal (lihat INTEGRASI-PORTAL.md).
  @Public()
  @Post('portal-login')
  async portalLogin(
    @Body() body: { token?: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.loginByPortalToken(body.token ?? '');
    this.setSessionCookie(res, result.accessToken);
    return result;
  }

  @Get('me')
  getProfile(@Req() req: Request & { user?: any }) {
    return { authenticated: true, user: req.user };
  }

  @Public()
  @Post('logout')
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('kelasku_token');
    return { message: 'Logout berhasil' };
  }
}
