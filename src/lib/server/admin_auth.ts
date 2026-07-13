import { db } from './firestore';
import crypto from 'crypto';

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
	const doc = await db.collection('admin_sessions').doc(uuid).get();

	if (doc.exists) {
		await db.collection('admin_sessions').doc(uuid).update({
			lastLogon: new Date()
		});
	}

	return doc.exists;
}

export async function deleteSession(uuid: string) {
	await db.collection('admin_sessions').doc(uuid).delete();
}
