import type { Edition } from '#lib/types/editions.js';
import { formatSelection } from './formatSelection.ts';

// Routes, maps and points belong to the editions of the race that they are used in.

interface EditionItem {
	editionIds?: string[];
}

export const isInEdition = ({ editionIds }: EditionItem, editionId: string | undefined) =>
	Boolean(editionId && editionIds?.includes(editionId));

export const getEditionOptions = (editions: Edition[]) =>
	editions.map(({ id, name }) => ({ value: id!, label: name || 'Uden navn' }));

/** Describes the editions of a route, map or point, eg. '2024, 2023' or 'Alle'. */
export const formatEditions = ({ editionIds }: EditionItem, editions: Edition[]) =>
	formatSelection(editionIds, getEditionOptions(editions));

/** Whether an item is shown in a list filtered by edition. Those without an edition are always shown, so new ones don't
 * seem to disappear. */
export const matchesEditionFilter = (item: EditionItem, editionId: string, editions: Edition[]) =>
	!editions.some(({ id }) => id === editionId) ||
	isInEdition(item, editionId) ||
	!editions.some(({ id }) => isInEdition(item, id));
