<script lang="ts">
  import type { CourseLandingPageProps } from '../types';
  import CourseSocialProof from '../course-social-proof.svelte';
  import CourseInfoBlocks from '../course-info-blocks.svelte';
  import CourseCurriculum from '../course-curriculum.svelte';
  import CourseChips from '../course-chips.svelte';
  import CourseSectionNav from '../course-section-nav.svelte';
  import CourseInstructor from '../course-instructor.svelte';
  import CourseReviews from '../course-reviews.svelte';
  import CoursePricing from '../course-pricing.svelte';
  import LandingThemeScope from '../landing-theme-scope.svelte';
  import { alignHeroCtaWithPricing, buildCourseSectionNavItems } from '../course-landing-page.helpers';
  import Fonts from './fonts.svelte';
  import Nav from './nav.svelte';
  import Hero from './hero.svelte';
  import Footer from './footer.svelte';

  let {
    orgName,
    logoUrl,
    navItems,
    authAction,
    hero,
    socialProof,
    info,
    curriculum,
    chips,
    instructor,
    reviews,
    pricing,
    footer,
    labels,
    learnerAccount,
    accent
  }: CourseLandingPageProps = $props();

  const heroProps = $derived(alignHeroCtaWithPricing(hero, pricing));
  const sectionNavItems = $derived(
    buildCourseSectionNavItems({ info, curriculum, chips, instructor, reviews }, labels)
  );
</script>

<Fonts />

<LandingThemeScope theme="sankofa" {accent} class="ui:font-sans">
  <div style="font-family: 'Source Sans 3', ui-sans-serif, system-ui, sans-serif; font-weight: 400;">
    <Nav {orgName} {logoUrl} {navItems} {authAction} {learnerAccount} />
    <main>
      <Hero hero={heroProps} />
      <CourseSectionNav variant="sankofa" items={sectionNavItems} {labels} />
      <CourseSocialProof variant="sankofa" {socialProof} {labels} />
      <CourseInfoBlocks variant="sankofa" {info} {labels} />
      <CourseCurriculum variant="sankofa" {curriculum} {labels} />
      {#if chips}
        <CourseChips variant="sankofa" {chips} {labels} />
      {/if}
      <CourseInstructor variant="sankofa" {instructor} {logoUrl} {labels} />
      <CourseReviews variant="sankofa" {reviews} {labels} />
      <CoursePricing variant="sankofa" {pricing} {labels} />
    </main>
    <Footer {orgName} {logoUrl} {footer} />
  </div>
</LandingThemeScope>
