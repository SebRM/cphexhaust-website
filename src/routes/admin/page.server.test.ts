import bcrypt from 'bcrypt';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const env = vi.hoisted(() => ({ dev: false, hash: '', cloudRunService: '' }));
vi.mock('$app/env', () => ({
	get dev() {
		return env.dev;
	}
}));
vi.mock('$app/env/private', () => ({
	get ADMIN_PASSWORD_HASH() {
		return env.hash;
	},
	get K_SERVICE() {
		return env.cloudRunService;
	}
}));

const { actions } = await import('./+page.server');
env.hash = await bcrypt.hash('correct', 4);

const set = vi.fn();
beforeEach(() => {
	set.mockClear();
	env.cloudRunService = '';
});
afterEach(() => vi.useRealTimers());

const logIn = (password: string, address = '127.0.0.1', forwardedFor?: string) => {
	const body = new FormData();
	body.set('password', password);
	return actions.default({
		request: new Request('https://website.test/admin', {
			method: 'POST',
			body,
			headers: forwardedFor ? { 'x-forwarded-for': forwardedFor } : {}
		}),
		cookies: { set },
		getClientAddress: () => address
	} as unknown as Parameters<typeof actions.default>[0]);
};

test('the session cookie is only sent over https on the website', async () => {
	env.dev = false;
	await expect(logIn('correct')).rejects.toMatchObject({ status: 303 });
	expect(set.mock.calls[0][2]).toMatchObject({ httpOnly: true, secure: true, sameSite: 'strict' });
});

test('phones can log in to the development server, which has no https', async () => {
	env.dev = true;
	await expect(logIn('correct')).rejects.toMatchObject({ status: 303 });
	expect(set.mock.calls[0][2]).toMatchObject({ httpOnly: true, secure: false });
});

test('a wrong password gives no session', async () => {
	expect(await logIn('wrong')).toMatchObject({ status: 401 });
	expect(set).not.toHaveBeenCalled();
});

const failTimes = async (times: number, ...client: [address?: string, forwardedFor?: string]) => {
	for (let i = 0; i < times; i++) await logIn('wrong', ...client);
};

test('after 10 wrong passwords, even the correct one is refused for 15 minutes', async () => {
	vi.useFakeTimers({ toFake: ['Date'] });
	await failTimes(10);
	expect(await logIn('correct')).toMatchObject({ status: 429 });
	expect(set).not.toHaveBeenCalled();

	vi.setSystemTime(Date.now() + 15 * 60_000 + 1);
	await expect(logIn('correct')).rejects.toMatchObject({ status: 303 });
});

test('sending many passwords at once gives no extra attempts', async () => {
	const results = await Promise.all(Array.from({ length: 30 }, () => logIn('wrong')));
	expect(results.filter(({ status }) => status === 401)).toHaveLength(10);
	expect(results.filter(({ status }) => status === 429)).toHaveLength(20);
});

test('logging in resets the attempts', async () => {
	await failTimes(9);
	await expect(logIn('correct')).rejects.toMatchObject({ status: 303 });
	await failTimes(9);
	await expect(logIn('correct')).rejects.toMatchObject({ status: 303 });
});

test('attempts by others do not lock out the user', async () => {
	await failTimes(11, '203.0.113.1');
	await expect(logIn('correct', '203.0.113.2')).rejects.toMatchObject({ status: 303 });
});

test('on Cloud Run, the address comes from Google and cannot be made up by the client', async () => {
	env.cloudRunService = 'cet-website';
	for (let i = 0; i < 10; i++) await logIn('wrong', '169.254.169.126', `10.0.0.${i}, 203.0.113.1`);
	expect(await logIn('wrong', '169.254.169.126', '10.0.0.99, 203.0.113.1')).toMatchObject({ status: 429 });
	await expect(logIn('correct', '169.254.169.126', '203.0.113.2')).rejects.toMatchObject({ status: 303 });
});

test('all IPv6 addresses of one connection share their attempts', async () => {
	for (let i = 0; i < 10; i++) await logIn('wrong', `2001:db8:1:2::${i}`);
	expect(await logIn('wrong', '2001:db8:1:2:aaaa:bbbb:cccc:dddd')).toMatchObject({ status: 429 });
	expect(await logIn('wrong', '2001:db8:1:3::1')).toMatchObject({ status: 401 });
});
