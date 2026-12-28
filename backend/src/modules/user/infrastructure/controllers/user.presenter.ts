import type { User } from '../../domain';

/** What anyone may see of a user. */
export const toPublicProfile = (user: User) => ({
  id: user.id,
  name: user.name,
  avatar: user.avatar,
  backdrop: user.backdrop,
  bio: user.bio,
  gender: user.gender,
  createdAt: user.createdAt,
});

/** What users see of themselves. */
export const toAccount = (user: User) => ({
  ...toPublicProfile(user),
  email: user.email,
  role: user.role,
  tier: user.tier,
  isActivated: user.isActivated,
});
