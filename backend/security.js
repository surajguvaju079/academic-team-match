import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}
export function verifyPassword(password, hash) {
  const [salt, value] = hash.split(':');
  const actual = scryptSync(password, salt, 64);
  const expected = Buffer.from(value, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
export const tokenHash = token => createHash('sha256').update(token).digest('hex');
export const publicUser = (user, contact = false) => ({
  id: user.id,
  name: user.name,
  role: user.role,
  status: user.status,
  profile: typeof user.profile === 'string' ? JSON.parse(user.profile) : user.profile,
  ...(contact ? {
    email: user.email
  } : {})
});
