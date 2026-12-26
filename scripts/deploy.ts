// Builds the website and deploys it to Cloud Run. Run with `npm run deploy`. See README.md.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const PROJECT = 'inner-melody-412909';
const REGION = 'europe-west1';
const SERVICE = 'cet-website';
const IMAGE = `${REGION}-docker.pkg.dev/${PROJECT}/cet-website/cet-website:latest`;

// Gives the new revision its own URL, so it can be tested before visitors see it.
const CANDIDATE_TAG = 'candidate';

interface CloudRunService {
	status: {
		url: string;
		latestReadyRevisionName: string;
		traffic: { tag?: string; url?: string }[];
	};
}

/** Runs a command and shows its output. Throws if it fails. */
function run(command: string, ...args: string[]) {
	execFileSync(command, args, { stdio: 'inherit' });
}

/** Runs a command and returns its output. Throws if it fails. */
function read(command: string, ...args: string[]) {
	return execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();
}

function step(message: string) {
	console.log(`\n=== ${message} ===`);
}

const cloudRunFlags = ['--project', PROJECT, '--region', REGION];

function describeService(): CloudRunService {
	return JSON.parse(read('gcloud', 'run', 'services', 'describe', SERVICE, ...cloudRunFlags, '--format=json'));
}

/** Requests the front page, which reads from Firestore, and throws unless it eventually responds with status 200. */
async function testFrontPage(url: string) {
	const attempts = 5;
	let result = '';

	for (let attempt = 1; attempt <= attempts; attempt++) {
		try {
			const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
			if (response.status === 200) return;
			result = `status ${response.status}`;
		} catch (error) {
			result = String(error);
		}
		console.log(`Attempt ${attempt} of ${attempts} failed: ${result}`);
		if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, 5000));
	}
	throw new Error(`The new version does not work (${result}). Visitors still see the old version. Tested: ${url}`);
}

async function deploy() {
	step('Checking the project');
	const changes = read('git', 'status', '--porcelain');
	if (changes) throw new Error(`Commit or stash your changes before deploying:\n${changes}`);
	if (!existsSync('.env')) throw new Error('.env is missing. It is needed to build and run the website.');
	const commit = read('git', 'rev-parse', '--short', 'HEAD');
	run('npm', 'test');
	run('npm', 'run', 'check');

	step(`Building ${commit}`);
	// Without provenance, each build is a single image in the registry, which the cleanup policy relies on.
	run('docker', 'build', '--provenance=false', '--label', 'app=cet-website', '-t', IMAGE, '.');

	step('Uploading the image');
	run('docker', 'push', IMAGE);

	step('Creating a new revision without visitors');
	const revisionFlags = [
		'--image',
		IMAGE,
		'--no-traffic',
		'--tag',
		CANDIDATE_TAG,
		'--update-labels',
		`commit=${commit}`
	];
	run('gcloud', 'run', 'deploy', SERVICE, ...cloudRunFlags, ...revisionFlags, '--quiet');

	step('Testing the new revision');
	const candidateUrl = describeService().status.traffic.find(({ tag }) => tag === CANDIDATE_TAG)?.url;
	if (!candidateUrl) throw new Error('Could not find the URL of the new revision. Visitors still see the old version.');
	await testFrontPage(candidateUrl);

	step('Sending visitors to the new revision');
	run('gcloud', 'run', 'services', 'update-traffic', SERVICE, ...cloudRunFlags, '--to-latest', '--quiet');

	step('Removing replaced images from this computer');
	try {
		run('docker', 'image', 'prune', '--force', '--filter', 'label=app=cet-website');
	} catch {
		console.warn('Could not remove old images. The deployment itself succeeded.');
	}

	const { url, latestReadyRevisionName } = describeService().status;
	console.log(`\nDeployed ${commit} as ${latestReadyRevisionName}: ${url}`);
}

try {
	await deploy();
} catch (error) {
	console.error(`\nDeployment stopped. ${error instanceof Error ? error.message : error}`);
	process.exitCode = 1;
}
