<script lang="ts">
  import type { CourseItem, OrgLandingPageLabels } from '../types';
  import { landingCoursePriceLabel } from '../landing-page-utils';

  interface Props {
    course: CourseItem;
    href?: string;
    labels?: OrgLandingPageLabels;
    index?: number;
  }

  let { course, href, labels, index = 0 }: Props = $props();

  const priceLabel = $derived(landingCoursePriceLabel(course, labels, { maximumFractionDigits: 0 }));
  const displayFont =
    'font-family: var(--landing-mono-family); letter-spacing: var(--landing-heading-tracking); font-weight: var(--landing-heading-weight);';
  const washes = ['#0D2A68', '#1766D9', '#5A01A7', '#21C02B'];
</script>

{#snippet body()}
  <div
    class="ui:relative ui:aspect-[16/10] ui:overflow-hidden ui:rounded-[4px]"
    style="background: {washes[index % washes.length]};"
  >
    {#if course.bannerImage}
      <img
        src={course.bannerImage}
        alt=""
        loading="lazy"
        decoding="async"
        class="ui:h-full ui:w-full ui:object-cover"
      />
    {/if}
  </div>
  <div class="ui:mt-5 ui:flex ui:flex-1 ui:flex-col ui:gap-2 ui:border-t ui:border-[var(--landing-fg)] ui:pt-4">
    <h3 class="ui:m-0 ui:text-2xl ui:leading-tight" style={displayFont}>{course.title}</h3>
    {#if course.description}
      <p class="ui:m-0 ui:line-clamp-3 ui:text-sm ui:leading-relaxed ui:text-[var(--landing-fg-muted)]">
        {course.description}
      </p>
    {/if}
    {#if priceLabel}
      <p class="ui:mt-auto ui:mb-0 ui:pt-4 ui:text-sm ui:font-medium">{priceLabel}</p>
    {/if}
  </div>
{/snippet}

{#if href}
  <a
    {href}
    class="er-course ui:flex ui:h-full ui:flex-col ui:rounded-[4px] ui:text-[var(--landing-fg)] ui:no-underline ui:focus-visible:outline-2 ui:focus-visible:outline-offset-2 ui:focus-visible:outline-[var(--landing-fg)]"
  >
    {@render body()}
  </a>
{:else}
  <div class="ui:flex ui:h-full ui:flex-col ui:text-[var(--landing-fg)]">
    {@render body()}
  </div>
{/if}

<style>
  .er-course h3 {
    text-decoration: underline;
    text-decoration-color: transparent;
    text-decoration-thickness: 2px;
    text-underline-offset: 4px;
    transition: text-decoration-color 0.2s ease;
  }

  .er-course:hover h3,
  .er-course:focus-visible h3 {
    text-decoration-color: #ffb81f;
  }

  @media (prefers-reduced-motion: reduce) {
    .er-course h3 {
      transition: none;
    }
  }
</style>
