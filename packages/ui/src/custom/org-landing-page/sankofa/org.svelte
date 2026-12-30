<script lang="ts">
  import { SvelteSet } from 'svelte/reactivity';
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
  const focus =
    'ui:focus-visible:outline-2 ui:focus-visible:outline-offset-2 ui:focus-visible:outline-[var(--landing-fg)]';

  const brokenLogos = new SvelteSet<string>();

  function logoSrc(value: string | undefined): string {
    if (!value) return '';

    const trimmed = value.trim();
    if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
    if (/^https?:\/\//i.test(trimmed)) return trimmed;

    return '';
  }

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
    const items = [...navItems];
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

  const partnerColumn = $derived(footer.columns.find((column) => /^partners?$/i.test(column.heading.trim())));
  const primaryPartners = $derived(
    (partnerColumn?.links ?? []).filter((link) => /wdcep/i.test(`${link.image ?? ''} ${link.href}`))
  );
  const backerPartners = $derived(
    (partnerColumn?.links ?? []).filter((link) => !/wdcep|erfsc/i.test(`${link.image ?? ''} ${link.href}`))
  );
  const heroVideo = $derived(embeddableVideo(hero.videoUrl));
  const heroPoster = $derived(hero.videoPoster?.trim() ?? '');
  const heroPhotos = $derived(hero.photos ?? []);
  const footerForRender = $derived(
    partnerColumn ? { ...footer, columns: footer.columns.filter((column) => column.id !== partnerColumn.id) } : footer
  );

  const pathItems = $derived.by(() => {
    const stored =
      highlights && highlights.enabled !== false ? highlights.items.filter((item) => item.title.trim()) : [];
    if (stored.length > 0) return stored;

    return eastRiverPathMilestones();
  });
  const outcomeAccents = ['#1766D9', '#21C02B', '#FFB81F', '#5A01A7'];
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
    class={showApplyBar ? 'er-apply-clearance' : ''}
  >
    <Nav {orgName} {logoUrl} navItems={headerNav} {authAction} {learnerAccount} {labels} />
    <main class="ui:pb-20 ui:md:pb-0">
      <div bind:this={heroSentinel}>
        <Hero {hero} markPath={!showPath} />
      </div>
      <Marquee items={EAST_RIVER_MARQUEE_ITEMS} />
      <ImpactStats stats={eastRiverImpactStats()} />
      <section
        class="ui:relative ui:overflow-hidden ui:px-5 ui:pt-16 ui:pb-6 ui:md:px-8 ui:md:pt-24"
        aria-label="Fellowship video and photos"
      >
        <p
          class="er-ward-mark ui:pointer-events-none ui:absolute ui:top-2 ui:left-1/2 ui:z-0 ui:-translate-x-1/2 ui:text-[clamp(4.5rem,16vw,11rem)] ui:leading-none ui:font-black ui:tracking-[-0.06em] ui:uppercase ui:md:top-4"
          aria-hidden="true"
        >
          Ward 7
        </p>
        <div
          class="ui:relative ui:z-10 ui:mx-auto ui:grid ui:max-w-[1180px] ui:gap-6 ui:lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)] ui:lg:items-stretch"
        >
          <div class="ui:overflow-hidden ui:rounded-2xl ui:bg-[var(--landing-card)]">
            {#if heroVideo.kind === 'youtube'}
              <iframe
                class="ui:aspect-video ui:w-full"
                src={heroVideo.src}
                title="East River fellowship video"
                allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowfullscreen
              ></iframe>
            {:else if heroVideo.kind === 'file'}
              <video
                class="ui:aspect-video ui:h-full ui:w-full ui:object-cover"
                controls
                playsinline
                preload="none"
                poster={heroPoster || undefined}
                src={heroVideo.src}
                aria-label="East River fellowship video"
              ></video>
            {:else}
              <div class="ui:flex ui:aspect-video ui:items-center ui:justify-center ui:p-6 ui:text-center">
                <p class="ui:m-0 ui:text-sm ui:text-[var(--landing-fg-muted)]">Hero video coming soon</p>
              </div>
            {/if}
          </div>
          <ul
            class="ui:m-0 ui:grid ui:list-none ui:grid-cols-2 ui:gap-3 ui:p-0 {heroPhotos.length > 0
              ? 'ui:lg:h-full'
              : ''}"
          >
            {#if heroPhotos.length > 0}
              {#each heroPhotos as photo (photo.src)}
                <li class="er-photo ui:min-h-0 ui:overflow-hidden ui:rounded-2xl ui:bg-[var(--landing-card)]">
                  <picture>
                    <source srcset={photo.src.replace(/\.jpe?g$/i, '.webp')} type="image/webp" />
                    <img
                      src={photo.src}
                      alt={photo.alt}
                      loading="lazy"
                      decoding="async"
                      class="ui:aspect-[4/3] ui:h-full ui:w-full ui:object-cover ui:transition-transform ui:duration-300 ui:lg:aspect-auto"
                    />
                  </picture>
                </li>
              {/each}
            {:else}
              {#each ['Mentors working with fellows', 'A fellowship session', 'Fellows building in Ward 7'] as label (label)}
                <li
                  class="ui:flex ui:h-28 ui:items-center ui:justify-center ui:rounded-2xl ui:bg-[var(--landing-card)] ui:px-4 ui:text-center ui:text-sm ui:text-[var(--landing-fg-muted)]"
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
          <section class="ui:px-5 ui:py-16 ui:md:px-8 ui:md:py-24" aria-labelledby="sankofa-links-heading">
            <div class="ui:mx-auto ui:max-w-[1180px]">
              <div class="ui:max-w-2xl">
                <h2
                  id="sankofa-links-heading"
                  class="ui:m-0 ui:text-4xl ui:leading-[1.05] ui:[font-weight:var(--landing-heading-weight)] ui:text-[var(--landing-fg)] ui:md:text-5xl"
                  style={displayFont}
                >
                  {links.heading}
                </h2>
                {#if links.description?.trim()}
                  <p class="ui:mt-4 ui:text-base ui:leading-relaxed ui:text-[var(--landing-fg-muted)] ui:md:text-lg">
                    {links.description}
                  </p>
                {/if}
              </div>
              <ul class="ui:mt-10 ui:grid ui:list-none ui:gap-4 ui:p-0 ui:sm:grid-cols-2">
                {#each links.cards as card, index (card.title + card.href)}
                  <li>
                    <a
                      href={safeHref(card.href)}
                      class="er-outcome ui:relative ui:flex ui:h-full ui:flex-col ui:overflow-hidden ui:rounded-2xl ui:border ui:border-[var(--landing-border)] ui:bg-[var(--landing-card)] ui:p-6 ui:no-underline ui:text-[var(--landing-fg)] {focus}"
                    >
                      <span
                        class="ui:absolute ui:inset-x-0 ui:top-0 ui:h-1.5"
                        style="background: {outcomeAccents[index % outcomeAccents.length]};"
                        aria-hidden="true"
                      ></span>
                      <span
                        class="ui:text-[13px] ui:font-semibold ui:tracking-[0.16em]"
                        style="color: {outcomeAccents[index % outcomeAccents.length]};"
                      >
                        ({String(index + 1).padStart(2, '0')})
                      </span>
                      <span
                        class="ui:mt-4 ui:text-2xl ui:leading-tight ui:[font-weight:var(--landing-heading-weight)]"
                        style={displayFont}>{card.title}</span
                      >
                      {#if card.description?.trim()}
                        <span
                          class="er-outcome-copy ui:mt-3 ui:text-sm ui:leading-relaxed ui:text-[var(--landing-fg-muted)]"
                          >{card.description}</span
                        >
                      {/if}
                    </a>
                  </li>
                {/each}
              </ul>
            </div>
          </section>
        </EditableLandingSection>
      {/if}

      {#if partnerColumn && partnerColumn.links.length > 0}
        <EditableLandingSection sectionKey="footer">
          <section
            id="partners"
            class="ui:scroll-mt-28 ui:px-5 ui:pb-16 ui:md:scroll-mt-24 ui:md:px-8 ui:md:pb-24"
            aria-labelledby="sankofa-partners-heading"
          >
            <div class="ui:mx-auto ui:max-w-[1180px]">
              <h2
                id="sankofa-partners-heading"
                class="ui:m-0 ui:text-4xl ui:leading-[1.05] ui:[font-weight:var(--landing-heading-weight)] ui:md:text-5xl"
                style={displayFont}
              >
                {partnerColumn.heading}
              </h2>
              {#if partnerColumn.description?.trim()}
                <p
                  class="ui:mt-4 ui:max-w-2xl ui:text-base ui:leading-relaxed ui:text-[var(--landing-fg-muted)] ui:md:text-lg"
                >
                  {partnerColumn.description}
                </p>
              {/if}
              <ul class="ui:mt-8 ui:grid ui:list-none ui:gap-3 ui:p-0 ui:sm:grid-cols-2">
                {#each primaryPartners.length > 0 ? primaryPartners : partnerColumn.links as link (link.id)}
                  {@const src = logoSrc(link.image)}
                  <li>
                    <a
                      href={safeHref(link.href)}
                      class="ui:flex ui:h-36 ui:items-center ui:justify-center ui:rounded-2xl ui:bg-[var(--landing-card)] ui:px-6 ui:py-5 ui:text-[var(--landing-fg)] ui:no-underline {focus}"
                    >
                      {#if src && !brokenLogos.has(link.id)}
                        <img
                          {src}
                          alt={link.label}
                          class="ui:h-16 ui:w-auto ui:max-w-full ui:object-contain"
                          onerror={() => brokenLogos.add(link.id)}
                        />
                      {:else}
                        <span
                          class="ui:text-center ui:text-lg ui:leading-snug ui:[font-weight:var(--landing-heading-weight)]"
                          style={displayFont}>{link.label}</span
                        >
                      {/if}
                    </a>
                  </li>
                {/each}
              </ul>
              {#if primaryPartners.length > 0 && backerPartners.length > 0}
                <h3
                  class="ui:mt-8 ui:mb-3 ui:text-sm ui:font-semibold ui:tracking-[0.14em] ui:text-[var(--landing-fg-muted)] ui:uppercase"
                >
                  Builders and backers
                </h3>
                <ul class="ui:grid ui:list-none ui:gap-3 ui:p-0 ui:sm:grid-cols-3">
                  {#each backerPartners as link (link.id)}
                    {@const src = logoSrc(link.image)}
                    <li>
                      <a
                        href={safeHref(link.href)}
                        class="ui:flex ui:h-20 ui:items-center ui:justify-center ui:rounded-2xl ui:bg-[var(--landing-card)] ui:px-4 ui:py-3 ui:text-[var(--landing-fg)] ui:no-underline {focus}"
                      >
                        {#if src && !brokenLogos.has(link.id)}
                          <img
                            {src}
                            alt={link.label}
                            class="ui:h-8 ui:w-auto ui:max-w-full ui:object-contain"
                            onerror={() => brokenLogos.add(link.id)}
                          />
                        {:else}
                          <span
                            class="ui:text-center ui:text-sm ui:[font-weight:var(--landing-heading-weight)]"
                            style={displayFont}>{link.label}</span
                          >
                        {/if}
                      </a>
                    </li>
                  {/each}
                </ul>
              {/if}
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
            class="ui:scroll-mt-28 ui:px-5 ui:py-16 ui:md:scroll-mt-24 ui:md:px-8 ui:md:py-28"
            aria-labelledby="sankofa-about-heading"
          >
            <div class="ui:mx-auto ui:max-w-[760px]">
              <h2
                id="sankofa-about-heading"
                class="ui:m-0 ui:text-4xl ui:leading-[1.08] ui:[font-weight:var(--landing-heading-weight)] ui:md:text-6xl"
                style={displayFont}
              >
                {callout.heading}
              </h2>
              {#if callout.description?.trim()}
                <p
                  class="ui:mt-6 ui:text-base ui:leading-relaxed ui:text-[var(--landing-fg)] ui:whitespace-pre-line ui:md:text-lg"
                >
                  {callout.description}
                </p>
              {/if}
              {#if callout.quote?.trim()}
                <p
                  class="ui:mt-8 ui:mb-0 ui:text-xl ui:leading-snug ui:[font-weight:var(--landing-heading-weight)]"
                  style={displayFont}
                >
                  {callout.quote}
                </p>
              {/if}
              {#if showCalloutAction}
                <div class="ui:mt-8">
                  <LandingButton
                    href={callout.action.href}
                    class="ui:h-11 ui:rounded-full ui:px-5 ui:focus-visible:ring-[var(--landing-fg)] ui:focus-visible:ring-offset-2"
                  >
                    {callout.action.label}
                  </LandingButton>
                </div>
              {/if}
            </div>
          </section>
        </EditableLandingSection>
      {/if}

      {#if audienceCards.length > 0}
        <EditableLandingSection sectionKey="audiences">
          <section
            id="join"
            class="ui:scroll-mt-28 ui:px-5 ui:py-16 ui:md:scroll-mt-24 ui:md:px-8 ui:md:py-24"
            aria-labelledby="sankofa-join-heading"
          >
            <div class="ui:mx-auto ui:max-w-[1180px]">
              <h2
                id="sankofa-join-heading"
                class="ui:m-0 ui:text-4xl ui:leading-[1.05] ui:[font-weight:var(--landing-heading-weight)] ui:md:text-5xl"
                style={displayFont}
              >
                {labels?.audiencesHeading || 'Get involved'}
              </h2>
              <ul class="ui:mt-8 ui:grid ui:list-none ui:gap-4 ui:p-0 ui:md:grid-cols-2">
                {#each audienceCards as card (card.id)}
                  <li
                    id={card.id}
                    class="er-join ui:relative ui:scroll-mt-28 ui:flex ui:flex-col ui:overflow-hidden ui:rounded-2xl ui:border ui:border-[var(--landing-border)] ui:bg-[var(--landing-card)] ui:p-6 ui:md:scroll-mt-24 ui:md:p-8"
                  >
                    <span
                      class="ui:absolute ui:inset-y-0 ui:left-0 ui:w-1.5"
                      style="background: {card.id === 'apply' ? '#FFB81F' : '#1766D9'};"
                      aria-hidden="true"
                    ></span>
                    <p
                      class="ui:m-0 ui:text-[12px] ui:font-semibold ui:tracking-[0.16em] ui:text-[var(--landing-accent)] ui:uppercase"
                    >
                      {card.eyebrow}
                    </p>
                    <h3
                      class="ui:mt-3 ui:mb-0 ui:text-3xl ui:leading-tight ui:[font-weight:var(--landing-heading-weight)]"
                      style={displayFont}
                    >
                      {card.title}
                    </h3>
                    <p class="ui:mt-3 ui:mb-0 ui:text-base ui:leading-relaxed ui:text-[var(--landing-fg-muted)]">
                      {card.body}
                    </p>
                    {#if card.href}
                      <div class="ui:mt-6">
                        <LandingButton
                          href={card.href}
                          class="er-cta ui:h-11 ui:rounded-full ui:px-5 ui:focus-visible:ring-[var(--landing-fg)] ui:focus-visible:ring-offset-2"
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
              <div class="ui:mb-8 ui:flex ui:flex-col ui:gap-4 ui:md:flex-row ui:md:items-end ui:md:justify-between">
                <h2
                  id="sankofa-courses-heading"
                  class="ui:m-0 ui:text-4xl ui:leading-tight ui:[font-weight:var(--landing-heading-weight)]"
                  style={displayFont}
                >
                  {labels?.catalogHeading ?? 'Courses'}
                </h2>
                {#if hasMoreCourses && courses.length > 0}
                  <LandingButton
                    href={disableCourseLinks ? undefined : '/courses'}
                    variant="secondary"
                    class="ui:rounded-full"
                  >
                    {labels?.browseCoursesLabel ?? 'Browse all courses'}
                  </LandingButton>
                {/if}
              </div>
              {#if coursesLoaded && courses.length === 0}
                <OrgLandingPageCoursesEmpty {labels} />
              {:else}
                <div class="ui:grid ui:grid-cols-1 ui:gap-4 ui:md:grid-cols-2 ui:lg:grid-cols-3">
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
        class="ui:fixed ui:inset-x-0 ui:bottom-0 ui:z-40 ui:border-t ui:border-[var(--landing-border)] ui:bg-[var(--landing-card)] ui:px-4 ui:py-3 ui:md:hidden"
      >
        <LandingButton
          href={applyHref}
          class="er-cta ui:h-11 ui:w-full ui:rounded-full ui:px-5 ui:focus-visible:ring-[var(--landing-fg)] ui:focus-visible:ring-offset-2"
        >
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
    -webkit-text-stroke: 2px rgb(13 42 104 / 0.28);
  }

  .er-photo:hover img {
    transform: scale(1.04);
  }

  .er-outcome,
  .er-join {
    transition:
      transform 0.18s ease,
      box-shadow 0.18s ease,
      border-color 0.18s ease;
  }

  .er-outcome:hover,
  .er-join:hover {
    transform: translateY(-4px);
    box-shadow: 0 12px 28px rgb(13 42 104 / 0.1);
    border-color: #0d2a68;
  }

  .er-outcome-copy {
    transition: transform 0.18s ease;
  }

  .er-outcome:hover .er-outcome-copy {
    transform: translateY(-2px);
  }

  .er-cta {
    transition:
      transform 0.18s ease,
      box-shadow 0.18s ease;
  }

  .er-cta:hover {
    transform: translateY(-2px);
  }

  .er-cta-arrow {
    display: inline-block;
    transition: transform 0.18s ease;
  }

  .er-cta:hover .er-cta-arrow {
    transform: translateX(4px);
  }

  .er-apply-clearance {
    padding-bottom: 7.5rem;
  }

  @media (min-width: 768px) {
    .er-apply-clearance {
      padding-bottom: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .er-photo img,
    .er-outcome,
    .er-join,
    .er-outcome-copy,
    .er-cta,
    .er-cta-arrow {
      transition: none;
      transform: none;
    }

    .er-photo:hover img,
    .er-outcome:hover,
    .er-join:hover,
    .er-outcome:hover .er-outcome-copy,
    .er-cta:hover,
    .er-cta:hover .er-cta-arrow {
      transform: none;
    }
  }
</style>
