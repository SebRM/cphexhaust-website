// Changes the password of the admin panel and logs everyone out. Run with `npm run adminpwd`. See README.md.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { parseArgs } from 'node:util';
import bcrypt from 'bcrypt';
import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const PROJECT = 'inner-melody-412909';
const SERVICE = 'cet-website';
const cloudRunFlags = ['--project', PROJECT, '--region', 'europe-west1'];

const MAX_BYTES = 72; // bcrypt ignores the rest

/** Runs a gcloud command and shows its progress. Returns its output, and throws if it fails. */
function gcloud(...args: string[]) {
	try {
		return execFileSync('gcloud', ['run', ...args, ...cloudRunFlags], {
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'inherit']
		});
	} catch {
		// The original error contains the whole command, including the hash of the password.
		throw new Error(`"gcloud run ${args[0]} ${args[1]}" failed. .env has not been changed.`);
	}
}

/** Asks for the password without showing what is typed. */
async function askForPassword() {
	const hidden = new Writable({ write: (_chunk, _encoding, done) => done() });
	const input = createInterface({ input: process.stdin, output: hidden, terminal: true });
	input.on('SIGINT', () => process.exit(1));
	const ask = async (question: string) => {
		process.stdout.write(question);
		const answer = await input.question('');
		process.stdout.write('\n');
		return answer;
	};

	const password = await ask('New password: ');
	const repeated = await ask('Repeat it: ');
	input.close();
	if (password !== repeated) throw new Error('The passwords are not the same.');
	return password;
}

function getPasswordArgument() {
	try {
		return parseArgs({ options: { pwd: { type: 'string' } } }).values.pwd;
	} catch {
		throw new Error("Use it like this: npm run adminpwd -- --pwd='NewPassword'");
	}
}

/** Updates the website. It stays on the version that visitors see now, instead of the newest image. */
function updateWebsite(hash: string) {
	const service = JSON.parse(gcloud('services', 'describe', SERVICE, '--format=json'));
	const revision = service.status.traffic.find(({ percent }: { percent?: number }) => percent === 100)?.revisionName;
	if (!revision) throw new Error('Could not find the version that visitors see.');
	const image = JSON.parse(gcloud('revisions', 'describe', revision, '--format=json')).status.imageDigest;
	if (!image) throw new Error('Could not find the image of the version that visitors see.');

	gcloud(
		'services',
		'update',
		SERVICE,
		'--image',
		image,
		'--update-env-vars',
		`ADMIN_PASSWORD_HASH=${hash}`,
		'--quiet'
	);
	gcloud('services', 'update-traffic', SERVICE, '--to-latest', '--quiet');
}

async function changePassword() {
	const password = getPasswordArgument() ?? (await askForPassword());
	if (!password) throw new Error('The password is empty.');
	if (Buffer.byteLength(password) > MAX_BYTES) throw new Error(`The password can be at most ${MAX_BYTES} bytes.`);

	const env = readFileSync('.env', 'utf8');
	const line = /^ADMIN_PASSWORD_HASH=.*$/m;
	if (!line.test(env)) throw new Error('ADMIN_PASSWORD_HASH is missing in .env. See .env.example.');
	const hash = await bcrypt.hash(password, 12);

	console.log('Changing the password on the website. This takes a minute...');
	updateWebsite(hash);

	// Vite would otherwise use the parts after each $ as names of variables.
	writeFileSync(
		'.env',
		env.replace(line, () => `ADMIN_PASSWORD_HASH="${hash.replaceAll('$', '\\$')}"`)
	);
	console.log('The password is changed on the website and in .env.');

	// Done last, so nobody can log in with the old password after this.
	initializeApp({ credential: applicationDefault(), projectId: PROJECT });
	const db = getFirestore('cet-website-db');
	await db.recursiveDelete(db.collection('admin_sessions'));
	await db.recursiveDelete(db.collection('login_attempts'));
	console.log('Everyone is logged out.');
}

try {
	await changePassword();
} catch (error) {
	console.error(`\nStopped before it was done. ${error instanceof Error ? error.message : error}`);
	process.exitCode = 1;
}
