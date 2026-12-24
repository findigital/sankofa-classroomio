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
  import { isAuthEntryHref } from './auth-href';
  import { embeddableVideo } from '@cio/utils/functions/embed-video';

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
    (partnerColumn?.links ?? []).filter((link) => /erfsc|wdcep/i.test(`${link.image ?? ''} ${link.href}`))
  );
  const backerPartners = $derived(
    (partnerColumn?.links ?? []).filter((link) => !/erfsc|wdcep/i.test(`${link.image ?? ''} ${link.href}`))
  );
  const heroVideo = $derived(embeddableVideo(hero.videoUrl));
  const heroPoster = $derived(hero.videoPoster?.trim() ?? '');
  const heroPhotos = $derived(hero.photos ?? []);
  const footerForRender = $derived(
    partnerColumn ? { ...footer, columns: footer.columns.filter((column) => column.id !== partnerColumn.id) } : footer
  );

  const pathItems = $derived(
    highlights && highlights.enabled !== false ? highlights.items.filter((item) => item.title.trim()) : []
  );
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
</script>

<Fonts />

<LandingThemeScope theme="sankofa" {accent} class="ui:font-sans">
  <div style="font-family: 'Source Sans 3', ui-sans-serif, system-ui, sans-serif; font-weight: 400;">
    <Nav {orgName} {logoUrl} navItems={headerNav} {authAction} {learnerAccount} {labels} />
    <main>
      <Hero {hero} markPath={!showPath} />
      <section class="ui:px-5 ui:pb-6 ui:md:px-8" aria-label="Fellowship video and photos">
        <div
          class="ui:mx-auto ui:grid ui:max-w-[1180px] ui:gap-6 ui:lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)] ui:lg:items-stretch"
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
                preload="metadata"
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
                <li class="ui:min-h-0 ui:overflow-hidden ui:rounded-2xl ui:bg-[var(--landing-card)]">
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    class="ui:aspect-[4/3] ui:h-full ui:w-full ui:object-cover ui:lg:aspect-auto"
                  />
                </li>
              {/each}
            {:else}
              {#each ['Mentors working with fellows', 'A Saturday session', 'Fellows building in Ward 7'] as label (label)}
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
                      class="ui:flex ui:h-full ui:flex-col ui:rounded-2xl ui:border ui:border-[var(--landing-border)] ui:bg-[var(--landing-card)] ui:p-6 ui:no-underline ui:text-[var(--landing-fg)] ui:transition-colors ui:hover:border-[var(--landing-accent)] {focus}"
                    >
                      <span
                        class="ui:text-[11px] ui:font-semibold ui:tracking-[0.16em] ui:text-[var(--landing-accent)]"
                      >
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span
                        class="ui:mt-4 ui:text-2xl ui:leading-tight ui:[font-weight:var(--landing-heading-weight)]"
                        style={displayFont}>{card.title}</span
                      >
                      {#if card.description?.trim()}
                        <span class="ui:mt-3 ui:text-sm ui:leading-relaxed ui:text-[var(--landing-fg-muted)]"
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
          <section
            id="path"
            class="ui:scroll-mt-28 ui:px-5 ui:py-16 ui:md:scroll-mt-24 ui:md:px-8 ui:md:py-24"
            aria-labelledby="sankofa-path-heading"
          >
            <div class="ui:mx-auto ui:max-w-[1180px]">
              <div class="ui:max-w-2xl">
                <h2
                  id="sankofa-path-heading"
                  class="ui:m-0 ui:text-4xl ui:leading-[1.05] ui:[font-weight:var(--landing-heading-weight)] ui:md:text-5xl"
                  style={displayFont}
                >
                  {highlights.heading}
                </h2>
                {#if highlights.description?.trim()}
                  <p class="ui:mt-4 ui:text-base ui:leading-relaxed ui:text-[var(--landing-fg-muted)] ui:md:text-lg">
                    {highlights.description}
                  </p>
                {/if}
              </div>
              {#if pathItems.length > 0}
                <ol class="ui:mt-10 ui:grid ui:list-none ui:gap-4 ui:p-0 ui:md:grid-cols-2 ui:xl:grid-cols-3">
                  {#each pathItems as item, index (item.title)}
                    <li
                      class="ui:rounded-2xl ui:border ui:border-[var(--landing-border)] ui:bg-[var(--landing-card)] ui:p-6"
                    >
                      <p
                        class="ui:m-0 ui:text-[11px] ui:font-semibold ui:tracking-[0.16em] ui:text-[var(--landing-accent)] ui:uppercase"
                      >
                        {String(index + 1).padStart(2, '0')}
                      </p>
                      <h3
                        class="ui:mt-3 ui:mb-0 ui:text-2xl ui:leading-tight ui:[font-weight:var(--landing-heading-weight)]"
                        style={displayFont}
                      >
                        {item.title}
                      </h3>
                      {#if item.description?.trim()}
                        <p class="ui:mt-3 ui:mb-0 ui:text-sm ui:leading-relaxed ui:text-[var(--landing-fg-muted)]">
                          {item.description}
                        </p>
                      {/if}
                    </li>
                  {/each}
                </ol>
              {/if}
            </div>
          </section>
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
                    class="ui:scroll-mt-28 ui:flex ui:flex-col ui:rounded-2xl ui:border ui:border-[var(--landing-border)] ui:bg-[var(--landing-card)] ui:p-6 ui:md:scroll-mt-24 ui:md:p-8"
                  >
                    <p
                      class="ui:m-0 ui:text-[11px] ui:font-semibold ui:tracking-[0.16em] ui:text-[var(--landing-accent)] ui:uppercase"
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
                          class="ui:h-11 ui:rounded-full ui:px-5 ui:focus-visible:ring-[var(--landing-fg)] ui:focus-visible:ring-offset-2"
                        >
                          {card.cta || card.title}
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
  </div>
</LandingThemeScope>
