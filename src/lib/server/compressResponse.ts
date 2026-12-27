// Responses smaller than this gain next to nothing from compression.
const MIN_SIZE = 1024;

const isCompressible = (response: Response) =>
	/^(text\/html|application\/json)\b/.test(response.headers.get('content-type') ?? '');

const acceptsGzip = (request: Request) =>
	(request.headers.get('accept-encoding') ?? '')
		.toLowerCase()
		.split(',')
		.some((encoding) => /^gzip\s*(;|$)/.test(encoding.trim()) && !/;\s*q=0(\.0*)?\s*$/.test(encoding));

/** Compresses HTML and JSON if the browser supports it. Neither SvelteKit nor Cloud Run does this for dynamic responses. */
export const compressResponse = (request: Request, response: Response) => {
	if (!response.body || !isCompressible(response) || response.headers.has('content-encoding')) return response;

	const size = response.headers.get('content-length');
	if (size !== null && Number(size) < MIN_SIZE) return response;

	// The ETag is deliberately kept as is, since SvelteKit compares it to the browser's to respond with 304 Not Modified.
	const headers = new Headers(response.headers);
	headers.append('vary', 'Accept-Encoding');

	let body: ReadableStream = response.body;
	if (acceptsGzip(request)) {
		headers.set('content-encoding', 'gzip');
		headers.delete('content-length');
		body = body.pipeThrough(new CompressionStream('gzip'));
	}

	return new Response(body, { status: response.status, statusText: response.statusText, headers });
};
