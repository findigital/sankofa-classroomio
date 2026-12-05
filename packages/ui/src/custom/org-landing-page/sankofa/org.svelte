<script lang="ts">
  import type { CourseItem, OrgLandingPageProps } from '../types';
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
    highlights
  }: OrgLandingPageProps = $props();

  const displayFont = 'font-family: var(--landing-mono-family); letter-spacing: -0.035em;';
  const focus =
    'ui:focus-visible:outline-2 ui:focus-visible:outline-offset-2 ui:focus-visible:outline-[var(--landing-fg)]';

  const partnerColumn = $derived(footer.columns.find((column) => /^partners?$/i.test(column.heading.trim())));
  const footerForRender = $derived(
    partnerColumn ? { ...footer, columns: footer.columns.filter((column) => column.id !== partnerColumn.id) } : footer
  );

  const pathItems = $derived(
    highlights && highlights.enabled !== false ? highlights.items.filter((item) => item.title.trim()) : []
  );
  const showPath = $derived(pathItems.length > 0);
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

<LandingThemeScope theme="sankofa" class="ui:font-sans">
  <div style="font-family: Inter, ui-sans-serif, system-ui, sans-serif;">
    <Nav {orgName} {logoUrl} {navItems} {authAction} {learnerAccount} />
    <main>
      <Hero {hero} markPath={!showPath} />

      {#if showLinks && links}
        <EditableLandingSection sectionKey="links">
          <section class="ui:px-5 ui:py-16 ui:md:px-8 ui:md:py-24" aria-labelledby="sankofa-links-heading">
            <div class="ui:mx-auto ui:max-w-[1180px]">
              <div class="ui:max-w-2xl">
                <h2
                  id="sankofa-links-heading"
                  class="ui:m-0 ui:text-4xl ui:leading-[1.05] ui:font-medium ui:text-[var(--landing-fg)] ui:md:text-5xl"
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
                      <span class="ui:text-[11px] ui:font-medium ui:tracking-[0.16em] ui:text-[var(--landing-accent)]">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span class="ui:mt-4 ui:text-2xl ui:leading-tight ui:font-medium" style={displayFont}
                        >{card.title}</span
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
                class="ui:m-0 ui:text-4xl ui:leading-[1.05] ui:font-medium ui:md:text-5xl"
                style={displayFont}
              >
                {partnerColumn.heading}
              </h2>
              <ul class="ui:mt-8 ui:grid ui:list-none ui:gap-3 ui:p-0 ui:sm:grid-cols-2 ui:lg:grid-cols-4">
                {#each partnerColumn.links as link (link.id)}
                  <li>
                    <a
                      href={safeHref(link.href)}
                      class="ui:flex ui:h-full ui:items-end ui:rounded-2xl ui:bg-[var(--landing-bg-section)] ui:px-5 ui:py-6 ui:text-lg ui:leading-snug ui:font-medium ui:text-[var(--landing-fg)] ui:no-underline ui:hover:bg-[var(--landing-card)] {focus}"
                      style={displayFont}
                    >
                      {link.label}
                    </a>
                  </li>
                {/each}
              </ul>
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
                  class="ui:m-0 ui:text-4xl ui:leading-[1.05] ui:font-medium ui:md:text-5xl"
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
                    <h3 class="ui:mt-3 ui:mb-0 ui:text-2xl ui:leading-tight ui:font-medium" style={displayFont}>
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
                class="ui:m-0 ui:text-4xl ui:leading-[1.08] ui:font-medium ui:md:text-6xl"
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

      {#if showCourses}
        <EditableLandingSection sectionKey="courses">
          <section id="courses" class="ui:px-5 ui:py-16 ui:md:px-8" aria-labelledby="sankofa-courses-heading">
            <div class="ui:mx-auto ui:max-w-[1180px]">
              <div class="ui:mb-8 ui:flex ui:flex-col ui:gap-4 ui:md:flex-row ui:md:items-end ui:md:justify-between">
                <h2
                  id="sankofa-courses-heading"
                  class="ui:m-0 ui:text-4xl ui:leading-tight ui:font-medium"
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
