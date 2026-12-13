import { timingSafeEqual } from 'crypto';

/**
 * Scheduled-job endpoints must be called with
 *   Authorization: Bearer <CRON_SECRET>
 * (EventBridge sends this header). If CRON_SECRET is not set, every call is refused.
 */
export function isAuthorizedCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = request.headers.get('authorization') || '';
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
