import { getOrderedDocuments } from '#lib/functions/getOrderedDocuments.ts';
import type { ListItemBase } from '#lib/types/NestedKeyOf.js';

export const createDocumentReferenceList = <T extends ListItemBase>(
	getCollection: () => string,
	getFields: () => string[],
	ids: string[]
) => {
	let allDocuments: T[] = $state([]);
	let selectedDocuments: T[] = $state([]);
	let initialized = $state(false);

	const load = async () => {
		allDocuments = (await getOrderedDocuments(getCollection(), getFields())) as T[];

		selectedDocuments = ids
			.map((id) => allDocuments.find((document) => document.id === id))
			.filter((document): document is T => document !== undefined);

		initialized = true;
	};

	const getIds = () => selectedDocuments.map((document) => document.id).filter((id): id is string => id !== undefined);

	return {
		get allDocuments() {
			return allDocuments;
		},

		get selectedDocuments() {
			return selectedDocuments;
		},

		set selectedDocuments(value: T[]) {
			selectedDocuments = value;
		},

		get initialized() {
			return initialized;
		},

		load,
		getIds
	};
};
