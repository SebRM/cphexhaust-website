/**
 * A set of functions called "actions" for `tile`
 */

import path from 'path';
import fs from 'fs/promises';

export default {
	find: async (ctx) => {
		const { m, z, x, y } = ctx.params;
		const filePath = path.join('public', 'tile', m, z, `${x}-${y}.png`);

		if (
			fs
				.access(filePath)
				.then(() => true)
				.catch(() => false)
		) {
			ctx.body = await fs.readFile(filePath);
			ctx.set('Content-Type', 'image/png');
		} else {
			ctx.status = 404;
			ctx.body = 'File not found';
		}
	},
};
