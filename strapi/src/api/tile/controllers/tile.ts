/**
 * A set of functions called "actions" for `tile`
 */

import path from 'path';
import { access, readFile } from 'fs/promises';

export default {
	find: async (ctx) => {
		const { m, z, x, y } = ctx.params;
		const filePath = path.join('public', 'tile', m, z, `${x}-${y}.png`);

		try {
			await access(filePath);
			ctx.body = await readFile(filePath);
			ctx.set('Content-Type', 'image/png');
		} catch {
			ctx.status = 404;
			ctx.body = 'File not found';
		}
	},
};
