// A minimal in-memory version of the parts of Firestore used by the tested code in src/lib/server.

type Data = Record<string, any>;
type Entry = { id: string; data: Data };

const collections = new Map<string, Map<string, Data>>();
let nextId = 1;
let addError: Error | undefined;

const getCollection = (name: string) => {
	if (!collections.has(name)) collections.set(name, new Map());
	return collections.get(name)!;
};

const snapshot = ({ id, data }: Entry) => ({ id, exists: true, data: () => structuredClone(data) });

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
		where: (field: unknown, operator: '>' | '==' | 'in', value: any) =>
			extend((entries) =>
				entries.filter(({ id, data }) => {
					const actual = typeof field === 'string' ? data[field] : id;
					if (operator === '>') return actual > value;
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

		doc: (id: string) => ({
			get: async () => {
				const data = getCollection(name).get(id);
				return data ? snapshot({ id, data }) : { id, exists: false, data: () => undefined };
			},

			set: async (data: Data) => {
				getCollection(name).set(id, structuredClone(data));
			},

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
	})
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
