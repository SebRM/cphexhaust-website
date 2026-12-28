import { afterEach, expect, test, vi } from 'vitest';
import { count } from '../../tests/fakeFirestore';
import { createSession, validateSession } from './adminAuth';

afterEach(() => vi.useRealTimers());

test('a session expires a year after logging in, no matter how much it is used', async () => {
	vi.useFakeTimers({ toFake: ['Date'] });
	vi.setSystemTime('2026-01-01');
	const session = await createSession('browser', '127.0.0.1');

	vi.setSystemTime('2026-12-31');
	expect(await validateSession(session)).toBe(true);

	vi.setSystemTime('2027-01-02');
	expect(await validateSession(session)).toBe(false);
	expect(count('admin_sessions')).toBe(0);
});
