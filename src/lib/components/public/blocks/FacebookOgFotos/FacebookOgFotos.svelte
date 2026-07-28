<script lang="ts">
	import FacebookEmbed from './FacebookEmbed.svelte';
	import PhotoCarousel from './PhotoCarousel.svelte';

	// TEMPORARY: To be replaced with fetch from database
	const picUrls = [
		'https://storage.googleapis.com/cet-website-uploads/uploads/54604998695_b6af36b29c_k_31a1419f69/54604998695_b6af36b29c_k_31a1419f69.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/51211342209_71da2e057b_o_a18c840f63/51211342209_71da2e057b_o_a18c840f63.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/54604999815_4b7ea8eb23_k_03845905f4/54604999815_4b7ea8eb23_k_03845905f4.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/stemning_3_e0d1a5db3a/stemning_3_e0d1a5db3a.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/stemning_6_3c5ebcd1ed/stemning_6_3c5ebcd1ed.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/stemning_5_c713a238c8/stemning_5_c713a238c8.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/stemning_9_c5cd2b5830/stemning_9_c5cd2b5830.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/54603801217_1ba0071114_k_78f18a74cb/54603801217_1ba0071114_k_78f18a74cb.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/54603819202_1468c51b5c_k_64892e3922/54603819202_1468c51b5c_k_64892e3922.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/54604889733_05715579d6_k_461ca3192b/54604889733_05715579d6_k_461ca3192b.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/stemning_4_14c595560e/stemning_4_14c595560e.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/stemning_8_07e9627d00/stemning_8_07e9627d00.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/54603819362_03de80b913_k_363e831a26/54603819362_03de80b913_k_363e831a26.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/54604889569_f86d6a5a07_k_772295f5d3/54604889569_f86d6a5a07_k_772295f5d3.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/stemning_b5130c73c2/stemning_b5130c73c2.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/48066485908_f1c3237469_o_5f764ae2e1/48066485908_f1c3237469_o_5f764ae2e1.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/48066553207_e1978190cd_o_7503f0b00d/48066553207_e1978190cd_o_7503f0b00d.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/stemning_7_a3ec1edc24/stemning_7_a3ec1edc24.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/51211354739_9193b1da03_o_b0991b5059/51211354739_9193b1da03_o_b0991b5059.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/54603801292_1fb6ce47d7_k_f2bb347e08/54603801292_1fb6ce47d7_k_f2bb347e08.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/stemning_2_1a6958f67f/stemning_2_1a6958f67f.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/54604680301_2234edf341_k_c82f1be001/54604680301_2234edf341_k_c82f1be001.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/54603800582_e69277f883_k_b2292699af/54603800582_e69277f883_k_b2292699af.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/54604998695_b6af36b29c_k_31a1419f69/54604998695_b6af36b29c_k_31a1419f69.jpg',
		'https://storage.googleapis.com/cet-website-uploads/uploads/51211342209_71da2e057b_o_a18c840f63/51211342209_71da2e057b_o_a18c840f63.jpg'
	] as string[];

	function shuffleArray(array: string[]) {
		for (let i = array.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[array[i], array[j]] = [array[j], array[i]];
		}
	}
	// svelte-ignore state_referenced_locally
	shuffleArray(picUrls);
</script>

<section class="fb-and-photos">
	<FacebookEmbed />
	<PhotoCarousel {picUrls} />
</section>

<style lang="scss">
	section {
		width: 100vw;
		height: 37rem;
		display: flex;
		flex-flow: row nowrap;
		position: relative;
		left: calc(-50vw + 50%);
	}

	@media only screen and (max-width: 900px) {
		section {
			display: block;
			height: auto;
		}
	}
</style>
