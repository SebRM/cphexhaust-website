import bcrypt from 'bcrypt';
import { beforeEach, expect, test, vi } from 'vitest';

const env = vi.hoisted(() => ({ dev: false, hash: '' }));
vi.mock('$app/env', () => ({
	get dev() {
		return env.dev;
	}
}));
vi.mock('$app/env/private', () => ({
	get ADMIN_PASSWORD_HASH() {
		return env.hash;
	}
}));

const { actions } = await import('./+page.server');
env.hash = await bcrypt.hash('correct', 4);

const set = vi.fn();
beforeEach(() => set.mockClear());

const logIn = (password: string) => {
	const body = new FormData();
	body.set('password', password);
	return actions.default({
		request: new Request('https://website.test/admin', { method: 'POST', body }),
		cookies: { set },
		getClientAddress: () => '127.0.0.1'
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
