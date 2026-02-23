import { Module, forwardRef } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { TOKEN_SERVICE, PASSWORD_SERVICE } from '../domain';
import {
    RegisterUseCase, LoginUseCase,
    RefreshTokenUseCase, LogoutUseCase, GetMeUseCase,
} from '../application';
import { JwtTokenService, BcryptPasswordService } from './adapters';
import { JwtStrategy, JwtRefreshStrategy } from './strategies';
import { JwtAuthGuard } from './guards';
import { AuthController } from './controllers';
import { UserModule } from '@/modules/user/infrastructure/user.module';
import { PrismaModule } from '@/shared/infrastructure/prisma/prisma.module';

@Module({
    imports: [
        forwardRef(() => UserModule),
        PrismaModule,
        PassportModule.register({ defaultStrategy: 'jwt' }),
        JwtModule.registerAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (configService: ConfigService) => ({
                secret: configService.get<string>('JWT_SECRET') || 'default-secret',
                signOptions: {
                    expiresIn: configService.get<string>('JWT_EXPIRES_IN', '15m') as any,
                },
            }),
        }),
    ],
    controllers: [AuthController],
    providers: [
        // Use Cases
        RegisterUseCase,
        LoginUseCase,
        RefreshTokenUseCase,
        LogoutUseCase,
        GetMeUseCase,
        // Strategies
        JwtStrategy,
        JwtRefreshStrategy,
        // Service bindings (Port -> Adapter)
        {
            provide: TOKEN_SERVICE,
            useClass: JwtTokenService,
        },
        {
            provide: PASSWORD_SERVICE,
            useClass: BcryptPasswordService,
        },
        // Global JWT guard — all routes protected by default; use @Public() to opt out
        {
            provide: APP_GUARD,
            useClass: JwtAuthGuard,
        },
    ],
    exports: [TOKEN_SERVICE, PASSWORD_SERVICE, JwtStrategy],
})
export class AuthModule { }
