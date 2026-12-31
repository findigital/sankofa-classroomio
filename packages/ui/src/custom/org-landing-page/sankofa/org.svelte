<script lang="ts">
  import type { CourseItem, LandingPageAudienceEntry, OrgLandingPageProps } from '../types';
  import { safeHref } from '../safe-href';
  import EditableLandingSection from '../editable-section.svelte';
  import LandingThemeScope from '../landing-theme-scope.svelte';
  import OrgLandingPageEmbed from '../embed.svelte';
  import OrgLandingPageCoursesEmpty from '../courses-empty.svelte';
  import LandingButton from '../landing-button.svelte';
  import Fonts from './fonts.svelte';
  import Nav from './nav.svelte';
  import Hero from './hero.svelte';
  import Footer from './footer.svelte';
  import CourseCard from './course-card.svelte';
  import Marquee from './marquee.svelte';
  import ImpactStats from './impact-stats.svelte';
  import PathJourney from './path-journey.svelte';
  import { isAuthEntryHref } from './auth-href';
  import { embeddableVideo } from '@cio/utils/functions/embed-video';
  import {
    EAST_RIVER_MARQUEE_ITEMS,
    eastRiverImpactStats,
    eastRiverPathMilestones
  } from '@cio/utils/constants/east-river-program';
  import { onMount } from 'svelte';

  let {
    orgName,
    logoUrl,
    navItems,
    authAction,
    hero,
    courses,
    hasMoreCourses = false,
    coursesLoaded = true,
    showCourses = true,
    disableCourseLinks = false,
    embed,
    callout,
    links,
    footer,
    labels,
    learnerAccount,
    highlights,
    audiences,
    accent
  }: OrgLandingPageProps = $props();

  const displayFont =
    'font-family: var(--landing-mono-family); letter-spacing: var(--landing-heading-tracking); font-weight: var(--landing-heading-weight);';
  const serifItalic = 'font-family: Fraunces, ui-serif, Georgia, serif; font-style: italic; font-weight: 500;';
  const eyebrowClass = 'ui:text-[13px] ui:font-bold ui:tracking-[0.18em] ui:uppercase';
  const focus =
    'ui:focus-visible:outline-2 ui:focus-visible:outline-offset-2 ui:focus-visible:outline-[var(--landing-fg)]';
  const ctaClass =
    'er-cta ui:h-12 ui:gap-3 ui:rounded-[3px] ui:px-6 ui:text-base ui:font-semibold ui:focus-visible:ring-[var(--landing-fg)] ui:focus-visible:ring-offset-2';

  function audienceCard(
    entry: LandingPageAudienceEntry | undefined,
    id: 'apply' | 'mentor',
    eyebrow: string,
    pendingBody: string
  ) {
    if (!entry || entry.enabled === false || !entry.label.trim()) return null;

    const href = entry.href?.trim() || '';
    const open = href.length > 0;
    const title = (open ? entry.heading : entry.pendingHeading)?.trim() || entry.heading?.trim() || entry.label.trim();
    const body = (open ? entry.blurb?.trim() : entry.pendingBlurb?.trim()) || (open ? '' : pendingBody);

    return {
      id,
      eyebrow,
      title,
      body,
      href: open ? href : undefined,
      cta: open ? entry.cta?.trim() || entry.label.trim() : undefined
    };
  }

  function audienceLink(entry: LandingPageAudienceEntry | undefined, anchor: string) {
    if (!entry || entry.enabled === false || !entry.label.trim()) return null;

    return {
      label: entry.label.trim(),
      href: entry.href?.trim() || anchor
    };
  }

  const headerNav = $derived.by(() => {
    const items = navItems.filter((item) => item.href.trim() !== '#partners');
    const apply = audienceLink(audiences?.apply, '#apply');
    const mentor = audienceLink(audiences?.mentor, '#mentor');
    if (apply) items.push(apply);
    if (mentor) items.push(mentor);

    return items;
  });

  const audienceCards = $derived.by(() => {
    const apply = audiences?.apply;
    const mentor = audiences?.mentor;
    const cards: {
      id: 'apply' | 'mentor';
      eyebrow: string;
      title: string;
      body: string;
      href?: string;
      cta?: string;
    }[] = [];

    const applyCard = audienceCard(
      apply,
      'apply',
      labels?.futureFellowsLabel || 'Future fellows',
      labels?.applyPendingLabel || "Applications aren't open yet. Check back soon."
    );
    const mentorCard = audienceCard(
      mentor,
      'mentor',
      labels?.mentorsLabel || 'Mentors',
      labels?.mentorPendingLabel || "We're not matching mentors yet."
    );
    if (applyCard) cards.push(applyCard);
    if (mentorCard) cards.push(mentorCard);

    return cards;
  });

  const logoColumn = $derived(
    footer.columns.find((column) => {
      const heading = column.heading.trim();
      return (
        column.id === 'partners' ||
        /^partners?$/i.test(heading) ||
        heading === 'Operated by the Washington DC Economic Partnership'
      );
    })
  );
  const heroVideo = $derived(embeddableVideo(hero.videoUrl));
  const heroPoster = $derived(hero.videoPoster?.trim() ?? '');
  const heroPhotos = $derived(hero.photos ?? []);
  const footerForRender = $derived(
    logoColumn ? { ...footer, columns: footer.columns.filter((column) => column.id !== logoColumn.id) } : footer
  );

  const pathItems = $derived.by(() => {
    const stored =
      highlights && highlights.enabled !== false ? highlights.items.filter((item) => item.title.trim()) : [];
    if (stored.length > 0) return stored;

    return eastRiverPathMilestones();
  });
  const applyHref = $derived(audiences?.apply?.href?.trim() || '/apply');
  const applyLabel = $derived(audiences?.apply?.cta?.trim() || 'Apply now');
  let showApplyBar = $state(false);
  let heroSentinel = $state<HTMLElement | null>(null);
  const showPath = $derived(
    Boolean(
      highlights &&
        highlights.enabled !== false &&
        (highlights.heading.trim() || highlights.description?.trim() || pathItems.length > 0)
    )
  );
  const showLinks = $derived(Boolean(links && links.enabled !== false && links.cards.length > 0));
  const showCallout = $derived(
    Boolean(callout && callout.enabled !== false && (callout.heading || callout.description))
  );
  const showCalloutAction = $derived.by(() => {
    const href = callout?.action?.href;
    if (!callout?.action?.label || !href) return false;
    if (isAuthEntryHref(href)) return false;

    const path = href.trim().split(/[?#]/)[0].replace(/\/+$/, '');

    return path !== '#about' && path !== '/courses';
  });

  function courseHref(course: CourseItem): string | undefined {
    if (disableCourseLinks) return undefined;

    return course.link || (course.slug ? `/course/${course.slug}` : undefined);
  }

  function numeral(index: number) {
    return String(index + 1).padStart(2, '0');
  }

  onMount(() => {
    const sentinel = heroSentinel;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        showApplyBar = Boolean(entry && !entry.isIntersecting);
      },
      { threshold: 0.15 }
    );
    observer.observe(sentinel);

    return () => observer.disconnect();
  });
</script>

<Fonts />

<LandingThemeScope theme="sankofa" {accent} class="ui:font-sans">
  <div
    style="font-family: 'Source Sans 3', ui-sans-serif, system-ui, sans-serif; font-weight: 400;"
    class="er-page {showApplyBar ? 'er-apply-clearance' : ''}"
  >
    <Nav {orgName} {logoUrl} navItems={headerNav} {authAction} {learnerAccount} {labels} />
    <main class="ui:pb-20 ui:md:pb-0">
      <div bind:this={heroSentinel}>
        <Hero {hero} markPath={!showPath} />
      </div>
      <Marquee items={EAST_RIVER_MARQUEE_ITEMS} />
      <ImpactStats stats={eastRiverImpactStats()} />

      <section
        class="ui:relative ui:overflow-hidden ui:px-5 ui:pt-16 ui:pb-20 ui:md:px-8 ui:md:pt-24 ui:md:pb-28"
        aria-label="Fellowship video and photos"
      >
        <p
          class="er-ward-mark ui:pointer-events-none ui:absolute ui:top-0 ui:left-1/2 ui:z-0 ui:m-0 ui:-translate-x-1/2 ui:text-[clamp(5rem,19vw,15rem)] ui:leading-none ui:font-black ui:tracking-[-0.06em] ui:whitespace-nowrap ui:uppercase"
          aria-hidden="true"
        >
          Ward 7
        </p>
        <div class="ui:relative ui:z-10 ui:mx-auto ui:max-w-[1180px] ui:pt-[clamp(2.5rem,10vw,8rem)]">
          <div class="er-frame ui:relative">
            <div class="ui:relative ui:overflow-hidden ui:rounded-[4px] ui:bg-[var(--landing-fg)]">
              {#if heroVideo.kind === 'youtube'}
                <iframe
                  class="ui:block ui:aspect-video ui:w-full"
                  src={heroVideo.src}
                  title="East River fellowship video"
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowfullscreen
                ></iframe>
              {:else if heroVideo.kind === 'file'}
                <video
                  class="ui:block ui:aspect-video ui:h-full ui:w-full ui:object-cover"
                  controls
                  playsinline
                  preload="none"
                  poster={heroPoster || undefined}
                  src={heroVideo.src}
                  aria-label="East River fellowship video"
                ></video>
              {:else}
                <div class="ui:flex ui:aspect-video ui:items-center ui:justify-center ui:p-6 ui:text-center">
                  <p class="ui:m-0 ui:text-sm ui:text-white/80">Hero video coming soon</p>
                </div>
              {/if}
            </div>
          </div>
          <ul
            class="ui:m-0 ui:mt-4 ui:grid ui:list-none ui:grid-cols-2 ui:gap-4 ui:p-0 ui:md:mt-6 ui:md:gap-6 {heroPhotos.length >=
            4
              ? 'ui:md:grid-cols-4'
              : 'ui:md:grid-cols-3'}"
          >
            {#if heroPhotos.length > 0}
              {#each heroPhotos as photo (photo.src)}
                <li class="er-photo ui:m-0 ui:overflow-hidden ui:rounded-[4px] ui:bg-[var(--landing-bg-section)]">
                  <picture>
                    <source srcset={photo.src.replace(/\.jpe?g$/i, '.webp')} type="image/webp" />
                    <img
                      src={photo.src}
                      alt={photo.alt}
                      loading="lazy"
                      decoding="async"
                      class="ui:block ui:aspect-[4/5] ui:h-full ui:w-full ui:object-cover"
                    />
                  </picture>
                </li>
              {/each}
            {:else}
              {#each ['Mentors working with fellows', 'A fellowship session', 'Fellows building in Ward 7'] as label (label)}
                <li
                  class="ui:flex ui:aspect-[4/5] ui:items-center ui:justify-center ui:rounded-[4px] ui:bg-[var(--landing-bg-section)] ui:px-4 ui:text-center ui:text-sm ui:text-[var(--landing-fg-muted)]"
                >
                  {label}
                </li>
              {/each}
            {/if}
          </ul>
        </div>
      </section>

      {#if showLinks && links}
        <EditableLandingSection sectionKey="links">
          <section
            class="ui:bg-[var(--landing-bg-section)] ui:px-5 ui:py-20 ui:md:px-8 ui:md:py-28"
            aria-labelledby="sankofa-links-heading"
          >
            <div class="ui:mx-auto ui:grid ui:max-w-[1180px] ui:gap-10 ui:lg:grid-cols-12 ui:lg:gap-8">
              <div class="ui:lg:col-span-4">
                <h2
                  id="sankofa-links-heading"
                  class="ui:m-0 ui:text-5xl ui:leading-[0.95] ui:text-[var(--landing-fg)] ui:md:text-6xl"
                  style={displayFont}
                >
                  {links.heading}
                </h2>
                {#if links.description?.trim()}
                  <p
                    class="ui:mt-5 ui:mb-0 ui:max-w-sm ui:text-lg ui:leading-relaxed ui:text-[var(--landing-fg-muted)]"
                  >
                    {links.description}
                  </p>
                {/if}
              </div>
              <ol class="ui:m-0 ui:list-none ui:border-b ui:border-[var(--landing-fg)] ui:p-0 ui:lg:col-span-8">
                {#each links.cards as card, index (card.title + card.href)}
                  <li class="ui:border-t ui:border-[var(--landing-fg)]">
                    <a
                      href={safeHref(card.href)}
                      class="er-outcome ui:grid ui:grid-cols-[2.75rem_minmax(0,1fr)] ui:items-baseline ui:gap-x-4 ui:px-2 ui:py-7 ui:no-underline ui:text-[var(--landing-fg)] ui:md:grid-cols-[4rem_minmax(0,1fr)_minmax(0,1.1fr)_2rem] ui:md:gap-x-6 ui:md:px-4 ui:md:py-9 {focus}"
                    >
                      <span class="er-outcome-num ui:text-2xl ui:md:text-3xl" style={serifItalic} aria-hidden="true"
                        >{numeral(index)}</span
                      >
                      <span class="ui:text-2xl ui:leading-tight ui:md:text-3xl" style={displayFont}>{card.title}</span>
                      {#if card.description?.trim()}
                        <span
                          class="er-outcome-copy ui:col-start-2 ui:mt-2 ui:text-base ui:leading-relaxed ui:md:col-start-3 ui:md:mt-0 ui:md:text-lg"
                          >{card.description}</span
                        >
                      {/if}
                      <span
                        class="er-outcome-arrow ui:hidden ui:text-2xl ui:md:col-start-4 ui:md:row-start-1 ui:md:block"
                        aria-hidden="true">→</span
                      >
                    </a>
                  </li>
                {/each}
              </ol>
            </div>
          </section>
        </EditableLandingSection>
      {/if}

      {#if showPath && highlights}
        <EditableLandingSection sectionKey="highlights">
          <PathJourney heading={highlights.heading} description={highlights.description} items={pathItems} />
        </EditableLandingSection>
      {/if}

      <OrgLandingPageEmbed {embed} {labels} variant="sankofa" />

      {#if showCallout && callout}
        <EditableLandingSection sectionKey="callout">
          <section
            id="about"
            class="ui:scroll-mt-28 ui:px-5 ui:pt-8 ui:pb-20 ui:md:scroll-mt-24 ui:md:px-8 ui:md:pt-12 ui:md:pb-28"
            aria-labelledby="sankofa-about-heading"
          >
            <div
              class="ui:mx-auto ui:grid ui:max-w-[1180px] ui:gap-10 ui:border-t-2 ui:border-[var(--landing-fg)] ui:pt-10 ui:lg:grid-cols-12 ui:lg:gap-8 ui:md:pt-14"
            >
              <h2
                id="sankofa-about-heading"
                class="ui:m-0 ui:text-4xl ui:leading-[1] ui:text-[var(--landing-fg)] ui:md:text-6xl ui:lg:col-span-6"
                style={displayFont}
              >
                {callout.heading}
              </h2>
              <div class="ui:lg:col-span-5 ui:lg:col-start-8 ui:lg:pt-2">
                {#if callout.description?.trim()}
                  <p
                    class="ui:m-0 ui:text-lg ui:leading-relaxed ui:whitespace-pre-line ui:text-[var(--landing-fg-muted)] ui:md:text-xl"
                  >
                    {callout.description}
                  </p>
                {/if}
                {#if callout.quote?.trim()}
                  <figure class="er-quote ui:m-0 ui:mt-10 ui:pt-8">
                    <blockquote
                      class="ui:m-0 ui:text-3xl ui:leading-[1.15] ui:text-[var(--landing-fg)] ui:md:text-4xl"
                      style={serifItalic}
                    >
                      {callout.quote}
                    </blockquote>
                  </figure>
                {/if}
                {#if showCalloutAction}
                  <div class="ui:mt-10">
                    <LandingButton href={callout.action.href} class={ctaClass}>
                      <span>{callout.action.label}</span>
                      <span class="er-cta-arrow" aria-hidden="true">→</span>
                    </LandingButton>
                  </div>
                {/if}
              </div>
            </div>
          </section>
        </EditableLandingSection>
      {/if}

      {#if audienceCards.length > 0}
        <EditableLandingSection sectionKey="audiences">
          <section
            id="join"
            class="ui:scroll-mt-28 ui:px-5 ui:pt-4 ui:pb-20 ui:md:scroll-mt-24 ui:md:px-8 ui:md:pb-28"
            aria-labelledby="sankofa-join-heading"
          >
            <div class="ui:mx-auto ui:max-w-[1180px]">
              <h2
                id="sankofa-join-heading"
                class="ui:m-0 ui:text-5xl ui:leading-[0.95] ui:text-[var(--landing-fg)] ui:md:text-6xl"
                style={displayFont}
              >
                {labels?.audiencesHeading || 'Get involved'}
              </h2>
              <ul
                class="ui:mt-10 ui:grid ui:list-none ui:gap-4 ui:p-0 ui:md:mt-14 {audienceCards.length > 1
                  ? 'ui:md:grid-cols-2'
                  : ''}"
              >
                {#each audienceCards as card (card.id)}
                  <li
                    id={card.id}
                    class="er-join ui:flex ui:scroll-mt-28 ui:flex-col ui:justify-between ui:gap-10 ui:rounded-[4px] ui:p-7 ui:md:min-h-[24rem] ui:md:scroll-mt-24 ui:md:p-10 {card.id ===
                    'apply'
                      ? 'is-apply ui:bg-[#0D2A68] ui:text-white'
                      : 'ui:bg-[#A5EBF3] ui:text-[#0D2A68]'}"
                  >
                    <div>
                      <p
                        class="ui:m-0 {eyebrowClass} {card.id === 'apply' ? 'ui:text-[#FFB81F]' : 'ui:text-[#0D2A68]'}"
                      >
                        {card.eyebrow}
                      </p>
                      <h3 class="ui:mt-4 ui:mb-0 ui:text-4xl ui:leading-[1] ui:md:text-5xl" style={displayFont}>
                        {card.title}
                      </h3>
                      {#if card.body}
                        <p
                          class="ui:mt-5 ui:mb-0 ui:max-w-md ui:text-lg ui:leading-relaxed {card.id === 'apply'
                            ? 'ui:text-white/85'
                            : 'ui:text-[#0D2A68]'}"
                        >
                          {card.body}
                        </p>
                      {/if}
                    </div>
                    {#if card.href}
                      <div>
                        <LandingButton
                          href={card.href}
                          class="{ctaClass} {card.id === 'apply'
                            ? 'ui:bg-[#FFB81F] ui:text-[#0D2A68] ui:hover:bg-white ui:focus-visible:ring-white ui:focus-visible:ring-offset-[#0D2A68]'
                            : 'ui:bg-[#0D2A68] ui:text-white ui:hover:bg-[#1766D9] ui:focus-visible:ring-[#0D2A68] ui:focus-visible:ring-offset-[#A5EBF3]'}"
                        >
                          <span>{card.cta || card.title}</span>
                          <span class="er-cta-arrow" aria-hidden="true">→</span>
                        </LandingButton>
                      </div>
                    {/if}
                  </li>
                {/each}
              </ul>
            </div>
          </section>
        </EditableLandingSection>
      {/if}

      {#if showCourses}
        <EditableLandingSection sectionKey="courses">
          <section id="courses" class="ui:px-5 ui:py-16 ui:md:px-8" aria-labelledby="sankofa-courses-heading">
            <div class="ui:mx-auto ui:max-w-[1180px]">
              <div
                class="ui:mb-8 ui:flex ui:flex-col ui:gap-4 ui:border-t-2 ui:border-[var(--landing-fg)] ui:pt-6 ui:md:flex-row ui:md:items-end ui:md:justify-between"
              >
                <h2
                  id="sankofa-courses-heading"
                  class="ui:m-0 ui:text-4xl ui:leading-tight ui:text-[var(--landing-fg)]"
                  style={displayFont}
                >
                  {labels?.catalogHeading ?? 'Courses'}
                </h2>
                {#if hasMoreCourses && courses.length > 0}
                  <LandingButton
                    href={disableCourseLinks ? undefined : '/courses'}
                    variant="secondary"
                    class="ui:h-11 ui:rounded-[3px] ui:px-5 ui:text-base ui:font-semibold"
                  >
                    {labels?.browseCoursesLabel ?? 'Browse all courses'}
                  </LandingButton>
                {/if}
              </div>
              {#if coursesLoaded && courses.length === 0}
                <OrgLandingPageCoursesEmpty {labels} />
              {:else}
                <div class="ui:grid ui:grid-cols-1 ui:gap-x-6 ui:gap-y-10 ui:md:grid-cols-2 ui:lg:grid-cols-3">
                  {#each courses as course, index (course.id)}
                    <CourseCard {course} href={courseHref(course)} {index} {labels} />
                  {/each}
                </div>
              {/if}
            </div>
          </section>
        </EditableLandingSection>
      {/if}
    </main>
    <Footer {orgName} {logoUrl} footer={footerForRender} />
    {#if showApplyBar}
      <div
        class="er-apply-bar ui:fixed ui:inset-x-0 ui:bottom-0 ui:z-40 ui:border-t ui:border-[var(--landing-border)] ui:bg-[var(--landing-bg)] ui:px-4 ui:py-3 ui:md:hidden"
      >
        <LandingButton href={applyHref} class="{ctaClass} ui:w-full">
          <span>{applyLabel}</span>
          <span class="er-cta-arrow" aria-hidden="true">→</span>
        </LandingButton>
      </div>
    {/if}
  </div>
</LandingThemeScope>

<style>
  .er-ward-mark {
    color: transparent;
    -webkit-text-stroke: 2px rgb(13 42 104 / 0.2);
  }

  .er-frame::before {
    content: '';
    position: absolute;
    inset: 1.25rem -1.25rem -1.25rem 1.25rem;
    z-index: -1;
    border-radius: 4px;
    background: #a5ebf3;
  }

  .er-quote {
    position: relative;
  }

  .er-quote::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 3rem;
    height: 3px;
    background: #ffb81f;
  }

  .er-photo img {
    transition: transform 0.5s cubic-bezier(0.2, 0.7, 0.2, 1);
  }

  .er-photo:hover img {
    transform: scale(1.035);
  }

  .er-outcome {
    background-image: linear-gradient(#0d2a68, #0d2a68);
    background-repeat: no-repeat;
    background-size: 0% 100%;
    transition:
      background-size 0.35s cubic-bezier(0.2, 0.7, 0.2, 1),
      color 0.2s ease;
  }

  .er-outcome-num {
    color: #1766d9;
    transition: color 0.2s ease;
  }

  .er-outcome-copy {
    color: var(--landing-fg-muted);
    transition: color 0.2s ease;
  }

  .er-outcome-arrow {
    transition: transform 0.25s ease;
  }

  .er-outcome:hover,
  .er-outcome:focus-visible {
    background-size: 100% 100%;
    color: #ffffff;
  }

  .er-outcome:hover .er-outcome-num,
  .er-outcome:focus-visible .er-outcome-num {
    color: #ffb81f;
  }

  .er-outcome:hover .er-outcome-copy,
  .er-outcome:focus-visible .er-outcome-copy {
    color: rgb(255 255 255 / 0.85);
  }

  .er-outcome:hover .er-outcome-arrow,
  .er-outcome:focus-visible .er-outcome-arrow {
    transform: translateX(6px);
  }

  .er-page :global(.er-cta) {
    transition:
      background-color 0.18s ease,
      color 0.18s ease,
      transform 0.18s ease;
  }

  .er-page :global(.er-cta:hover) {
    transform: translateY(-1px);
  }

  .er-cta-arrow {
    display: inline-block;
    transition: transform 0.2s ease;
  }

  .er-page :global(.er-cta:hover .er-cta-arrow) {
    transform: translateX(4px);
  }

  .er-apply-clearance {
    padding-bottom: 7.5rem;
  }

  @media (min-width: 768px) {
    .er-apply-clearance {
      padding-bottom: 0;
    }

    .er-photo:nth-child(even) {
      transform: translateY(2.5rem);
    }
  }

  @media (max-width: 767px) {
    .er-frame::before {
      inset: 0.75rem -0.5rem -0.75rem 0.75rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .er-photo img,
    .er-outcome,
    .er-outcome-num,
    .er-outcome-copy,
    .er-outcome-arrow,
    .er-cta-arrow,
    .er-page :global(.er-cta),
    .er-page :global(.er-cta .er-cta-arrow) {
      transition: none;
    }

    .er-photo:hover img,
    .er-page :global(.er-cta:hover),
    .er-page :global(.er-cta:hover .er-cta-arrow),
    .er-outcome:hover .er-outcome-arrow,
    .er-outcome:focus-visible .er-outcome-arrow {
      transform: none;
    }
  }
</style>
