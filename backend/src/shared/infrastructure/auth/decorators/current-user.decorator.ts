import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import type { AuthenticatedUser, RequestWithUser } from '../authenticated-user';

/** The signed-in person. A call without one (server key, @Public) is refused rather than handed `undefined`. */
export const CurrentUser = createParamDecorator((_: unknown, context: ExecutionContext): AuthenticatedUser => {
  const { user } = context.switchToHttp().getRequest<RequestWithUser>();
  if (!user?.userId) throw new UnauthorizedException();
  return user;
});

/** For routes that also answer our web server or strangers, and only show more to someone who is signed in. */
export const OptionalUser = createParamDecorator(
  (_: unknown, context: ExecutionContext): AuthenticatedUser | undefined =>
    context.switchToHttp().getRequest<RequestWithUser>().user,
);
