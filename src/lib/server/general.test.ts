import { expect, test } from 'vitest';
import { read, seed } from '../../tests/fakeFirestore';
import { getPublicGeneralData, setGeneralData } from './general';

const integrations = { facebook: 'cet', instagram: 'cet', sportstiming: 'old' };
const general = { date: '2020-01-01', startTime: '09:00', integrations, sponsors: [] };
const edition = { order: 100, name: '2027', date: '2027-06-19', startTime: '10:00', sportstiming: '17273' };

test('visitors get the race data of the active edition', async () => {
	seed('general', { latest: { ...general, activeEditionId: 'active' } });
	seed('editions', { active: edition, other: { ...edition, date: '2026-06-20' } });

	expect(await getPublicGeneralData()).toMatchObject({
		date: '2027-06-19',
		startTime: '10:00',
		integrations: { facebook: 'cet', instagram: 'cet', sportstiming: '17273' },
		sponsors: []
	});
});

test('data that is missing in the active edition is not taken from an earlier race', async () => {
	seed('general', { latest: { ...general, activeEditionId: 'active' } });
	seed('editions', { active: { ...edition, date: '', sportstiming: '' } });

	expect(await getPublicGeneralData()).toMatchObject({ date: '', integrations: { sportstiming: '' } });
});

test('the old race data is used until there is an active edition', async () => {
	seed('general', { latest: general });
	expect(await getPublicGeneralData()).toMatchObject({ date: '2020-01-01', integrations: { sportstiming: 'old' } });

	seed('general', { latest: { ...general, activeEditionId: 'deleted' } });
	expect(await getPublicGeneralData()).toMatchObject({ date: '2020-01-01', integrations: { sportstiming: 'old' } });
});

test('saving a part of the general data keeps the rest', async () => {
	seed('general', { latest: general });
	await setGeneralData({ activeEditionId: 'active' });
	expect(read('general', 'latest')).toEqual({ ...general, activeEditionId: 'active' });
});
