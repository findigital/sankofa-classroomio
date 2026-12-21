<script lang="ts">
  import type { LandingPageHero } from '../types';
  import LandingButton from '../landing-button.svelte';
  import Motif from './motif.svelte';

  interface Props {
    hero: LandingPageHero;
    markPath?: boolean;
  }

  let { hero, markPath = false }: Props = $props();

  const displayFont =
    'font-family: var(--landing-mono-family); letter-spacing: var(--landing-heading-tracking); font-weight: var(--landing-heading-weight);';

  const trimmedHeading = $derived(hero.heading.trim());
  const headingWords = $derived(trimmedHeading.split(/\s+/).filter(Boolean));
  const wardAccent = 'Ward 7.';
  const accentWord = $derived(
    trimmedHeading.endsWith(wardAccent) && trimmedHeading.length > wardAccent.length
      ? wardAccent
      : headingWords.length > 1
        ? headingWords[headingWords.length - 1]
        : ''
  );
  const headingLead = $derived(accentWord ? trimmedHeading.slice(0, -accentWord.length).trimEnd() : trimmedHeading);

  const subParts = $derived(hero.subheading.split(/\n\s*\n/));
  const displayLine = $derived(subParts.length > 1 ? subParts[0].trim() : '');
  const bodyCopy = $derived((subParts.length > 1 ? subParts.slice(1).join('\n\n') : hero.subheading).trim());

  const stats = $derived((hero.stats ?? []).filter((stat) => stat.label.trim() && stat.value.trim()));
  const image = $derived(hero.image?.trim() ?? '');
  const featured = $derived(image ? undefined : stats[0]);
  const rowStats = $derived(image ? stats : stats.slice(1));

  const showSecondary = $derived(Boolean(hero.secondaryAction?.label && hero.secondaryAction.href));
</script>

<section
  id={markPath && !image ? 'path' : undefined}
  class="ui:scroll-mt-28 ui:px-5 ui:pt-10 ui:pb-6 ui:md:scroll-mt-24 ui:md:px-8 ui:md:pt-16 ui:md:pb-8"
>
  <div
    class="ui:mx-auto ui:grid ui:max-w-[1180px] ui:items-end ui:gap-10 ui:lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.75fr)] ui:lg:gap-12"
  >
    <div>
      {#if hero.eyebrow?.trim()}
        <p
          class="ui:m-0 ui:mb-6 ui:inline-flex ui:items-center ui:gap-2 ui:rounded-full ui:border ui:border-[var(--landing-border)] ui:bg-[var(--landing-card)] ui:px-3 ui:py-1 ui:text-[11px] ui:font-medium ui:tracking-[0.14em] ui:text-[var(--landing-fg-muted)] ui:uppercase"
        >
          <span class="ui:size-1.5 ui:rounded-full ui:bg-[var(--landing-accent)]" aria-hidden="true"></span>
          {hero.eyebrow}
        </p>
      {/if}

      <h1
        class="ui:m-0 ui:max-w-[11em] ui:text-[clamp(2.7rem,6.4vw,5.4rem)] ui:leading-[0.92] ui:text-[var(--landing-fg)]"
        style={displayFont}
      >
        {headingLead}{#if accentWord}<span
            class="ui:ml-[0.2em] ui:font-medium ui:italic ui:text-[var(--landing-accent)]"
            style="font-family: Fraunces, ui-serif, Georgia, serif;">{accentWord}</span
          >{/if}
        {#if displayLine}
          <span class="ui:mt-1 ui:block">{displayLine}</span>
        {/if}
      </h1>

      {#if bodyCopy}
        <p class="ui:mt-6 ui:max-w-[46rem] ui:text-base ui:leading-relaxed ui:text-[var(--landing-fg)] ui:md:text-lg">
          {bodyCopy}
        </p>
      {/if}

      <div class="ui:mt-8 ui:flex ui:flex-wrap ui:items-center ui:gap-3">
        <LandingButton
          href={hero.primaryAction.href}
          disabled={hero.primaryAction.disabled}
          class="ui:h-11 ui:rounded-full ui:px-5 ui:focus-visible:ring-[var(--landing-fg)] ui:focus-visible:ring-offset-2 ui:focus-visible:ring-offset-[var(--landing-bg)]"
        >
          {hero.primaryAction.label}
        </LandingButton>
        {#if showSecondary && hero.secondaryAction}
          <LandingButton
            href={hero.secondaryAction.href}
            variant="secondary"
            class="ui:h-11 ui:rounded-full ui:px-5 ui:focus-visible:ring-[var(--landing-fg)] ui:focus-visible:ring-offset-2"
          >
            {hero.secondaryAction.label}
          </LandingButton>
        {/if}
      </div>
    </div>

    {#if image || featured}
      <div
        class="ui:relative ui:min-h-[280px] ui:overflow-hidden ui:rounded-3xl ui:text-[var(--landing-bg)]"
        style="background:
          radial-gradient(120% 90% at 100% 0%, rgb(23 102 217 / 0.85), transparent 58%),
          radial-gradient(90% 80% at 0% 100%, rgb(165 235 243 / 0.45), transparent 55%),
          var(--landing-fg);"
      >
        {#if image}
          <img src={image} alt="" class="ui:absolute ui:inset-0 ui:h-full ui:w-full ui:object-cover" />
        {:else if featured}
          <Motif
            class="ui:pointer-events-none ui:absolute ui:-right-6 ui:-bottom-8 ui:size-40 ui:text-[var(--landing-bg)] ui:opacity-25"
          />
          <div
            class="ui:relative ui:flex ui:h-full ui:min-h-[320px] ui:flex-col ui:justify-between ui:gap-10 ui:p-6 ui:md:p-7"
          >
            <div>
              <p class="ui:m-0 ui:text-[11px] ui:font-medium ui:tracking-[0.16em] ui:uppercase">{featured.label}</p>
              <p class="ui:m-0 ui:mt-3 ui:text-5xl ui:leading-none ui:md:text-6xl" style={displayFont}>
                {featured.value}
              </p>
            </div>
            {#if rowStats.length > 0}
              <dl class="ui:m-0">
                {#each rowStats as stat (stat.label + stat.value)}
                  <div
                    class="ui:flex ui:flex-wrap ui:items-baseline ui:justify-between ui:gap-x-4 ui:gap-y-1 ui:border-t ui:border-[var(--landing-bg)]/20 ui:py-2.5"
                  >
                    <dt class="ui:text-[11px] ui:font-medium ui:tracking-[0.14em] ui:uppercase">{stat.label}</dt>
                    <dd class="ui:m-0 ui:ml-auto ui:text-right ui:text-sm ui:font-semibold">{stat.value}</dd>
                  </div>
                {/each}
              </dl>
            {/if}
          </div>
        {/if}
      </div>
    {/if}
  </div>
</section>

{#if image && rowStats.length > 0}
  <section
    id={markPath ? 'path' : undefined}
    class="ui:scroll-mt-28 ui:px-5 ui:pb-4 ui:md:scroll-mt-24 ui:md:px-8"
    aria-label={rowStats.map((stat) => stat.label).join(', ')}
  >
    <div
      class="ui:mx-auto ui:max-w-[1180px] ui:rounded-3xl ui:bg-[var(--landing-bg-section)] ui:px-4 ui:py-8 ui:md:px-8"
    >
      <dl class="ui:m-0 ui:grid ui:grid-cols-2 ui:gap-x-6 ui:gap-y-8 ui:md:grid-cols-4">
        {#each rowStats as stat (stat.label + stat.value)}
          <div>
            <dd
              class="ui:m-0 ui:text-4xl ui:leading-none ui:text-[var(--landing-fg)] ui:md:text-5xl"
              style={displayFont}
            >
              {stat.value}
            </dd>
            <dt
              class="ui:mt-2 ui:text-[11px] ui:font-medium ui:tracking-[0.14em] ui:text-[var(--landing-fg-muted)] ui:uppercase"
            >
              {stat.label}
            </dt>
          </div>
        {/each}
      </dl>
    </div>
  </section>
{/if}
