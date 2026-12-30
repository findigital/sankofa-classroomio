<script lang="ts">
  import type { LandingPageHero } from '../types';
  import LandingButton from '../landing-button.svelte';

  interface Props {
    hero: LandingPageHero;
    markPath?: boolean;
  }

  let { hero, markPath = false }: Props = $props();

  const displayFont =
    'font-family: var(--landing-mono-family); letter-spacing: var(--landing-heading-tracking); font-weight: var(--landing-heading-weight);';
  const serifItalic =
    'font-family: Fraunces, ui-serif, Georgia, serif; font-style: italic; font-weight: 500; letter-spacing: -0.01em;';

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
  class="er-hero ui:relative ui:scroll-mt-28 ui:overflow-hidden ui:px-5 ui:pt-12 ui:pb-12 ui:md:scroll-mt-24 ui:md:px-8 ui:md:pt-20 ui:md:pb-20"
>
  <div
    class="er-guides ui:pointer-events-none ui:absolute ui:inset-y-0 ui:left-1/2 ui:hidden ui:w-full ui:max-w-[1180px] ui:-translate-x-1/2 ui:lg:block"
    aria-hidden="true"
  ></div>
  <div
    class="ui:relative ui:mx-auto ui:grid ui:max-w-[1180px] ui:gap-12 ui:lg:grid-cols-12 ui:lg:items-end ui:lg:gap-8"
  >
    <div class="ui:lg:col-span-8">
      {#if hero.eyebrow?.trim()}
        <p
          class="er-hero-eyebrow ui:m-0 ui:mb-8 ui:flex ui:items-center ui:gap-3 ui:text-[13px] ui:font-bold ui:tracking-[0.18em] ui:text-[var(--landing-fg)] ui:uppercase"
        >
          <span class="ui:h-0.5 ui:w-10 ui:shrink-0 ui:bg-[#FB182D]" aria-hidden="true"></span>
          {hero.eyebrow}
        </p>
      {/if}

      <h1
        class="er-hero-heading ui:m-0 ui:max-w-[10.5em] ui:text-[clamp(2.9rem,7vw,6.25rem)] ui:leading-[0.9] ui:text-[var(--landing-fg)]"
        style={displayFont}
      >
        {headingLead}{#if accentWord}{' '}<span
            class="er-ward ui:relative ui:inline-block ui:text-[var(--landing-fg)]"
            style={serifItalic}
            >{accentWord}<svg
              class="er-ward-line ui:pointer-events-none ui:absolute ui:right-0 ui:-bottom-1 ui:left-0 ui:h-3 ui:w-full"
              viewBox="0 0 180 12"
              fill="none"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M3 8.5C42 3.5 92 2.5 177 7.5" stroke="#FFB81F" stroke-width="5" stroke-linecap="round" />
            </svg></span
          >{/if}
        {#if displayLine}
          <span class="ui:mt-1 ui:block">{displayLine}</span>
        {/if}
      </h1>

      {#if bodyCopy}
        <p
          class="er-hero-copy ui:mt-8 ui:mb-0 ui:max-w-[38rem] ui:text-lg ui:leading-relaxed ui:text-[var(--landing-fg-muted)] ui:md:text-xl ui:md:leading-relaxed"
        >
          {bodyCopy}
        </p>
      {/if}

      <div class="er-hero-ctas ui:mt-10 ui:flex ui:flex-wrap ui:items-center ui:gap-x-8 ui:gap-y-4">
        <LandingButton
          href={hero.primaryAction.href}
          disabled={hero.primaryAction.disabled}
          class="er-cta ui:h-12 ui:gap-3 ui:rounded-[3px] ui:px-6 ui:text-base ui:font-semibold ui:focus-visible:ring-[var(--landing-fg)] ui:focus-visible:ring-offset-2 ui:focus-visible:ring-offset-[var(--landing-bg)]"
        >
          <span>{hero.primaryAction.label}</span>
          <span class="er-cta-arrow" aria-hidden="true">→</span>
        </LandingButton>
        {#if showSecondary && hero.secondaryAction}
          <LandingButton
            href={hero.secondaryAction.href}
            variant="tertiary"
            class="er-text-link ui:h-12 ui:rounded-none ui:px-0 ui:text-base ui:font-semibold ui:text-[var(--landing-fg)] ui:hover:bg-transparent ui:focus-visible:ring-[var(--landing-fg)] ui:focus-visible:ring-offset-2"
          >
            {hero.secondaryAction.label}
          </LandingButton>
        {/if}
      </div>
    </div>

    {#if image}
      <figure class="er-hero-side ui:m-0 ui:lg:col-span-4">
        <img src={image} alt="" class="ui:aspect-[4/5] ui:w-full ui:rounded-[4px] ui:object-cover ui:lg:aspect-[3/4]" />
      </figure>
    {:else if featured}
      <dl class="er-hero-side ui:m-0 ui:border-t-2 ui:border-[var(--landing-fg)] ui:pt-5 ui:lg:col-span-4 ui:lg:mb-2">
        <div>
          <dt class="ui:text-[13px] ui:font-bold ui:tracking-[0.18em] ui:text-[var(--landing-fg-muted)] ui:uppercase">
            {featured.label}
          </dt>
          <dd
            class="ui:m-0 ui:mt-2 ui:text-[clamp(3rem,6vw,4.75rem)] ui:leading-[0.95] ui:text-[var(--landing-fg)]"
            style={serifItalic}
          >
            {featured.value}
          </dd>
        </div>
        {#each rowStats as stat (stat.label + stat.value)}
          <div
            class="ui:mt-5 ui:flex ui:flex-wrap ui:items-baseline ui:justify-between ui:gap-x-6 ui:gap-y-1 ui:border-t ui:border-[var(--landing-border)] ui:pt-4"
          >
            <dt class="ui:text-[13px] ui:font-bold ui:tracking-[0.18em] ui:text-[var(--landing-fg-muted)] ui:uppercase">
              {stat.label}
            </dt>
            <dd class="ui:m-0 ui:text-right ui:text-lg ui:leading-snug ui:font-bold ui:text-[var(--landing-fg)]">
              {stat.value}
            </dd>
          </div>
        {/each}
      </dl>
    {/if}
  </div>
</section>

{#if image && rowStats.length > 0}
  <section
    id={markPath ? 'path' : undefined}
    class="ui:scroll-mt-28 ui:px-5 ui:pb-8 ui:md:scroll-mt-24 ui:md:px-8"
    aria-label={rowStats.map((stat) => stat.label).join(', ')}
  >
    <dl
      class="ui:mx-auto ui:m-0 ui:grid ui:max-w-[1180px] ui:grid-cols-2 ui:border-t-2 ui:border-[var(--landing-fg)] ui:md:grid-cols-4"
    >
      {#each rowStats as stat (stat.label + stat.value)}
        <div class="er-ledger-cell ui:border-[var(--landing-border)] ui:py-6 ui:pr-6">
          <dd
            class="ui:m-0 ui:text-3xl ui:leading-tight ui:text-[var(--landing-fg)] ui:md:text-4xl"
            style={serifItalic}
          >
            {stat.value}
          </dd>
          <dt
            class="ui:mt-2 ui:text-[13px] ui:font-bold ui:tracking-[0.18em] ui:text-[var(--landing-fg-muted)] ui:uppercase"
          >
            {stat.label}
          </dt>
        </div>
      {/each}
    </dl>
  </section>
{/if}

<style>
  .er-guides {
    background-image: repeating-linear-gradient(
      to right,
      rgb(13 42 104 / 0.07) 0,
      rgb(13 42 104 / 0.07) 1px,
      transparent 1px,
      transparent calc(100% / 12)
    );
    mask-image: linear-gradient(to bottom, black 0%, black 55%, transparent 100%);
  }

  .er-ledger-cell + .er-ledger-cell {
    border-left-width: 1px;
    padding-left: 1.5rem;
  }

  .er-hero-eyebrow,
  .er-hero-copy,
  .er-hero-ctas,
  .er-hero-side {
    animation: er-rise 0.7s cubic-bezier(0.2, 0.7, 0.2, 1) both;
  }

  .er-hero-heading {
    animation: er-lift 0.8s cubic-bezier(0.2, 0.7, 0.2, 1) both;
  }

  .er-hero-copy {
    animation-delay: 0.14s;
  }

  .er-hero-ctas {
    animation-delay: 0.22s;
  }

  .er-hero-side {
    animation-delay: 0.3s;
  }

  .er-ward-line path {
    stroke-dasharray: 190;
    stroke-dashoffset: 190;
    animation: er-draw 0.8s ease 0.45s forwards;
  }

  .er-hero :global(.er-cta) {
    transition:
      background-color 0.18s ease,
      transform 0.18s ease;
  }

  .er-hero :global(.er-cta:hover) {
    transform: translateY(-1px);
  }

  .er-cta-arrow {
    display: inline-block;
    transition: transform 0.2s ease;
  }

  .er-hero :global(.er-cta:hover .er-cta-arrow) {
    transform: translateX(4px);
  }

  .er-hero :global(.er-text-link) {
    background-image: linear-gradient(#ffb81f, #ffb81f);
    background-position: 0 calc(100% - 0.55rem);
    background-repeat: no-repeat;
    background-size: 100% 3px;
    transition: background-size 0.22s ease;
  }

  .er-hero :global(.er-text-link:hover) {
    background-size: 100% 0.85rem;
  }

  @keyframes er-rise {
    from {
      opacity: 0;
      transform: translateY(14px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes er-lift {
    from {
      transform: translateY(18px);
    }
    to {
      transform: translateY(0);
    }
  }

  @keyframes er-draw {
    to {
      stroke-dashoffset: 0;
    }
  }

  @media (max-width: 767px) {
    .er-ledger-cell:nth-child(odd) {
      border-left-width: 0;
      padding-left: 0;
    }

    .er-ledger-cell:nth-child(n + 3) {
      border-top-width: 1px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .er-hero-eyebrow,
    .er-hero-heading,
    .er-hero-copy,
    .er-hero-ctas,
    .er-hero-side,
    .er-ward-line path,
    .er-cta-arrow,
    .er-hero :global(.er-cta),
    .er-hero :global(.er-text-link) {
      animation: none;
      transition: none;
      transform: none;
      opacity: 1;
      stroke-dashoffset: 0;
    }
  }
</style>
