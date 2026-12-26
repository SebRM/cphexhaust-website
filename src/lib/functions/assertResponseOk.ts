// Throws an error with a user-facing message if a response from the admin API was not successful.
export const assertResponseOk = async (response: Response) => {
	if (response.ok) return;

	// The admin API responds with 401 or 403 if the session is missing or no longer valid (see hooks.server.ts).
	if (response.status === 401 || response.status === 403) {
		throw new Error('Din session er udløbet. Log ind igen i en ny fane, og prøv derefter igen her.');
	}

	// The body is not necessarily JSON, so fall back to the status code.
	const body = await response.json().catch(() => null);
	throw new Error(body?.error || body?.message || `Serveren svarede med fejlkode ${response.status}.`);
};
