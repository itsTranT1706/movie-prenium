import type { Request } from 'express';
import type { AuthenticatedUser } from '@/shared/domain';

export type { AuthenticatedUser };

/** `user` is what JwtStrategy found. It is missing on @Public routes and on calls made with the server key. */
export type RequestWithUser = Request & { user?: AuthenticatedUser };
