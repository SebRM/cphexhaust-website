<script lang="ts">
	import { getOrderedDocuments } from '$lib/functions/getOrderedDocuments';
	import type { RuteviserBlock } from '$lib/types/blocks';
	import type { Course } from '$lib/types/courses';
	import List from '$lib/components/admin/large/List.svelte';
	import Popup from '$lib/components/admin/ui/Popup.svelte';
	import SelectField from '$lib/components/admin/ui/SelectField.svelte';
	import Button from '$lib/components/admin/ui/Button.svelte';
	import { goto } from '$app/navigation';
	import BoundsField from '$lib/components/admin/ui/BoundsField.svelte';

	let { block = $bindable() }: { block: RuteviserBlock } = $props();

	if (!block.courseIds) block.courseIds = [];

	let allCourses: Course[] = $state([]);
	let selectedCourses: Course[] = $state([]);

	let initialized = $state(false);

	$effect(() => {
		if (!initialized) return;
		block.courseIds = selectedCourses.map((course) => course.id).filter((id): id is string => id !== undefined);
	});

	const getSelectedCourses = async () => {
		allCourses = (await getOrderedDocuments('courses', ['name', 'year', 'distance', 'elevation'])) as Course[];
		selectedCourses = block.courseIds.map((id: string) => {
			return allCourses.filter((course: Course) => course.id === id)[0];
		});
		initialized = true;
	};

	let editingCourse: null | number = $state(null);
</script>

<BoundsField label="Bounds" bind:bounds={block.bounds} />

<div class="spacing-2"></div>

<p><b>Ruter</b></p>

{#await getSelectedCourses()}
	<p>Henter tilgængelige ruter...</p>
{:then _}
	<List
		bind:listItems={selectedCourses}
		headings={['Navn', 'År', 'Længde', 'Stigning']}
		displayKeys={['name', 'year', 'distance', 'elevation']}
		editListItem={async (i: number) => {
			editingCourse = i;
		}}
	/>
{/await}

{#if editingCourse !== null}
	<Popup
		close={() => {
			editingCourse = null;
		}}
	>
		{@const options = allCourses.map((course: Course) => {
			return { value: course, label: `${course.name} (${course.year})` };
		})}
		<div class="popup-contents">
			<SelectField label="Vælg rute" bind:value={selectedCourses[editingCourse]} {options} />

			<Button
				buttonColor="var(--theme-light)"
				textColor="var(--theme-dark)"
				onclick={() => goto(`../ruter/${selectedCourses[editingCourse ?? 0].id}`)}
			>
				<span class="material-icons-round">open_in_new</span> &nbsp; Redigér rute
			</Button>
		</div>
	</Popup>
{/if}

<style lang="scss">
	.spacing-2 {
		height: 2rem;
	}

	.popup-contents {
		display: flex;
		flex-flow: column wrap;
		gap: 0.5rem;
		align-items: start;
	}
</style>
