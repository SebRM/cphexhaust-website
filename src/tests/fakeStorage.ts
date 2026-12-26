// A minimal in-memory version of the Google Cloud Storage bucket. Maps file addresses to their content.
export const files = new Map<string, string>();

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
		}
	})
};

export const reset = () => files.clear();
