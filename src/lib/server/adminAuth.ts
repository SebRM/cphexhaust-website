import { db } from './firestore';
import crypto from 'crypto';
import type { Timestamp } from 'firebase-admin/firestore';

const SESSION_LIFETIME = 365 * 24 * 60 * 60_000; // Milliseconds after logging in

export async function createSession(userAgent: string | null, ip: string) {
	const uuid = crypto.randomUUID();

	await db.collection('admin_sessions').doc(uuid).set({
		createdAt: new Date(),
		lastLogon: new Date(),
		userAgent,
		ip
	});

	return uuid;
}

export async function validateSession(uuid: string) {
	const session = db.collection('admin_sessions').doc(uuid);
	const createdAt: Timestamp | undefined = (await session.get()).data()?.createdAt;
	if (!createdAt) return false;

	if (createdAt.toMillis() + SESSION_LIFETIME < Date.now()) {
		await session.delete();
		return false;
	}

	await session.update({ lastLogon: new Date() });
	return true;
}

export async function deleteSession(uuid: string) {
	await db.collection('admin_sessions').doc(uuid).delete();
}
