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
  <div class="ui:relative ui:aspect-[16/10] ui:overflow-hidden" style="background: {washes[index % washes.length]};">
    {#if course.bannerImage}
      <img src={course.bannerImage} alt="" class="ui:h-full ui:w-full ui:object-cover" />
    {/if}
  </div>
  <div class="ui:flex ui:flex-1 ui:flex-col ui:gap-2 ui:p-5">
    <h3 class="ui:m-0 ui:text-xl ui:leading-tight" style={displayFont}>{course.title}</h3>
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
    class="ui:flex ui:h-full ui:flex-col ui:overflow-hidden ui:rounded-2xl ui:border ui:border-[var(--landing-border)] ui:bg-[var(--landing-card)] ui:text-[var(--landing-fg)] ui:no-underline ui:focus-visible:outline-2 ui:focus-visible:outline-offset-2 ui:focus-visible:outline-[var(--landing-fg)]"
  >
    {@render body()}
  </a>
{:else}
  <div
    class="ui:flex ui:h-full ui:flex-col ui:overflow-hidden ui:rounded-2xl ui:border ui:border-[var(--landing-border)] ui:bg-[var(--landing-card)] ui:text-[var(--landing-fg)]"
  >
    {@render body()}
  </div>
{/if}
