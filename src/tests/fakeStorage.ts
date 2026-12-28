// A minimal in-memory version of the Google Cloud Storage bucket. Maps file addresses to their content.
export const files = new Map<string, string>();

// The upload sessions that were created.
export const uploadSessions: { address: string; origin?: string; metadata?: { contentType?: string } }[] = [];

export const bucket = {
	file: (address: string) => ({
		address,

		copy: async (destination: { address: string }) => {
			const content = files.get(address);
			if (content === undefined) throw new Error(`No such file: ${address}`);
			files.set(destination.address, content);
		},

		delete: async () => {
			files.delete(address);
		},

		createResumableUpload: async (options: { origin?: string; metadata?: { contentType?: string } }) => {
			uploadSessions.push({ address, ...options });
			return [`https://storage.test/session/${uploadSessions.length}`];
		}
	})
};

export const reset = () => {
	files.clear();
	uploadSessions.length = 0;
};
