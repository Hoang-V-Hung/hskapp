import type { User } from './types';

export function profileName(
  profile: Pick<User, 'fullName' | 'username'> | undefined,
  fallback: string,
) {
  const fullName = profile?.fullName?.trim();
  const username = profile?.username?.trim();
  if (fullName) return fullName;
  if (username) return username;
  return fallback;
}
