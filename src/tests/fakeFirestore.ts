import { FieldValue, Timestamp } from 'firebase-admin/firestore';

// A minimal in-memory version of the parts of Firestore used by the tested code in src/lib/server.

type Data = Record<string, any>;
type Entry = { id: string; data: Data };

const collections = new Map<string, Map<string, Data>>();
let nextId = 1;
let lastTransaction: Promise<unknown> = Promise.resolve();
let addError: Error | undefined;

const getCollection = (name: string) => {
	if (!collections.has(name)) collections.set(name, new Map());
	return collections.get(name)!;
};

// Like in Firestore, fields that are not mentioned are kept, and the document must exist.
const update = (name: string, id: string, changes: Data) => {
	const data = getCollection(name).get(id);
	if (!data) throw new Error(`No document to update: ${name}/${id}`);

	for (const [field, value] of Object.entries(changes)) {
		if (!(value instanceof FieldValue)) {
			data[field] = structuredClone(value);
			continue;
		}
		// The transforms have no public way to read what they do.
		const { methodName, elements } = value as unknown as { methodName: string; elements: unknown[] };
		const others = (data[field] ?? []).filter((element: unknown) => !elements.includes(element));
		if (methodName === 'FieldValue.arrayRemove') data[field] = others;
		else if (methodName === 'FieldValue.arrayUnion') {
			data[field] = [...new Set([...(data[field] ?? []), ...elements])];
		} else throw new Error(`${methodName} is not supported by the fake Firestore`);
	}
};

type Reference = { collection: string; id: string };

// Firestore returns dates as timestamps.
const snapshot = ({ id, data }: Entry) => ({
	id,
	exists: true,
	data: () =>
		Object.fromEntries(
			Object.entries(structuredClone(data)).map(([field, value]) => [
				field,
				value instanceof Date ? Timestamp.fromDate(value) : value
			])
		) as Data
});

const query = (name: string, transforms: ((entries: Entry[]) => Entry[])[] = []) => {
	const extend = (transform: (entries: Entry[]) => Entry[]) => query(name, [...transforms, transform]);

	return {
		select: (...fields: string[]) =>
			extend((entries) =>
				entries.map(({ id, data }) => ({
					id,
					data: Object.fromEntries(fields.filter((field) => field in data).map((field) => [field, data[field]]))
				}))
			),

		orderBy: (field: string, direction: 'asc' | 'desc' = 'asc') =>
			extend((entries) =>
				[...entries].sort((a, b) => (a.data[field] - b.data[field]) * (direction === 'asc' ? 1 : -1))
			),

		limit: (count: number) => extend((entries) => entries.slice(0, count)),

		// The field is a FieldPath object when filtering by document id.
		where: (field: unknown, operator: '>' | '<=' | '==' | 'in', value: any) =>
			extend((entries) =>
				entries.filter(({ id, data }) => {
					const actual = typeof field === 'string' ? data[field] : id;
					if (operator === '>') return actual > value;
					if (operator === '<=') return actual <= value;
					if (operator === '==') return actual === value;
					if (operator === 'in') return value.includes(actual);
					throw new Error(`Operator ${operator} is not supported by the fake Firestore`);
				})
			),

		get: async () => {
			const entries = [...getCollection(name)].map(([id, data]) => ({ id, data }));
			return { docs: transforms.reduce((result, transform) => transform(result), entries).map(snapshot) };
		}
	};
};

export const db = {
	collection: (name: string) => ({
		...query(name),

		doc: (id = `new-${nextId++}`) => ({
			id,
			collection: name,

			get: async () => {
				const data = getCollection(name).get(id);
				return data ? snapshot({ id, data }) : { id, exists: false, data: () => undefined };
			},

			set: async (data: Data) => {
				getCollection(name).set(id, structuredClone(data));
			},

			update: async (data: Data) => update(name, id, data),

			delete: async () => {
				getCollection(name).delete(id);
			}
		}),

		add: async (data: Data) => {
			if (addError) throw addError;
			const id = `new-${nextId++}`;
			getCollection(name).set(id, structuredClone(data));
			return { id };
		}
	}),

	// Transactions that use the same document wait for each other, like in Firestore. Here all of them do.
	runTransaction: <T>(run: (transaction: any) => Promise<T>): Promise<T> => {
		const result = lastTransaction.then(() =>
			run({
				get: (reference: { get: () => unknown }) => reference.get(),
				set: ({ collection, id }: Reference, data: Data) => getCollection(collection).set(id, structuredClone(data))
			})
		);
		lastTransaction = result.catch(() => {});
		return result;
	},

	batch: () => {
		const writes: (() => void)[] = [];
		return {
			set: ({ collection, id }: Reference, data: Data) =>
				writes.push(() => getCollection(collection).set(id, structuredClone(data))),
			update: ({ collection, id }: Reference, data: Data) => writes.push(() => update(collection, id, data)),
			delete: ({ collection, id }: Reference) => writes.push(() => getCollection(collection).delete(id)),
			// Nothing is changed if one of the writes fails.
			commit: async () => {
				const before = structuredClone(collections);
				try {
					for (const write of writes) write();
				} catch (error) {
					collections.clear();
					for (const [name, documents] of before) collections.set(name, documents);
					throw error;
				}
			}
		};
	}
};

export const seed = (name: string, documents: Record<string, Data>) => {
	for (const [id, data] of Object.entries(documents)) getCollection(name).set(id, structuredClone(data));
};

export const read = (name: string, id: string) => structuredClone(getCollection(name).get(id));
export const count = (name: string) => getCollection(name).size;
export const failNextAdds = (error: Error) => (addError = error);

export const reset = () => {
	collections.clear();
	addError = undefined;
	nextId = 1;
};
