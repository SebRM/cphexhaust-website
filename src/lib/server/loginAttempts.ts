import { K_SERVICE } from '$app/env/private';
import { db } from './firestore';

const MAX_ATTEMPTS = 10;
const PERIOD = 15 * 60_000; // Milliseconds

/** Identifies who is trying to log in, so one person can't lock out others. */
export const getClientId = (request: Request, getClientAddress: () => string) => {
	// On Cloud Run, the connection comes from a proxy that is shared by everyone. The proxy adds the real address as the
	// last one in this header. The ones before it come from the client and can be made up.
	const forwarded = K_SERVICE ? request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() : undefined;
	const address = forwarded || getClientAddress();

	const ipv4 = address.match(/\d+\.\d+\.\d+\.\d+$/)?.[0];
	if (ipv4 || !address.includes(':')) return ipv4 ?? address;

	// A single connection usually has at least 2^64 IPv6 addresses, which all have the same first four groups.
	const [start, end] = address.split('::').map((part) => part.split(':').filter(Boolean));
	const zeros = Array(Math.max(8 - start.length - (end?.length ?? 0), 0)).fill('0');
	return [...start, ...zeros, ...(end ?? [])].slice(0, 4).join(':');
};

/** Counts an attempt to log in. Returns false if there have been too many, and the password must not be checked.
 *
 * The attempts are in the database, because there can be several servers. The transaction makes sure that attempts at
 * the same time are all counted. */
export const registerLoginAttempt = (clientId: string) =>
	db.runTransaction(async (transaction) => {
		const reference = db.collection('login_attempts').doc(clientId);
		const previous = (await transaction.get(reference)).data() as { count: number; expiresAt: number } | undefined;
		const isActive = previous && previous.expiresAt > Date.now();

		if (isActive && previous.count >= MAX_ATTEMPTS) return false;

		transaction.set(
			reference,
			isActive
				? { count: previous.count + 1, expiresAt: previous.expiresAt }
				: { count: 1, expiresAt: Date.now() + PERIOD }
		);
		return true;
	});

/** Resets the attempts of a user who has logged in, and removes the old attempts of everyone else. */
export const clearLoginAttempts = async (clientId: string) => {
	const attempts = db.collection('login_attempts');
	const expired = await attempts.where('expiresAt', '<=', Date.now()).get();
	await Promise.all([clientId, ...expired.docs.map(({ id }) => id)].map((id) => attempts.doc(id).delete()));
};
