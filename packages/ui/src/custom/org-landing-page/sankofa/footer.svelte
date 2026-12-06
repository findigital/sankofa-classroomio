<script lang="ts">
  import type { OrgLandingPageFooterConfig } from '../types';
  import { safeHref } from '../safe-href';
  import EditableLandingSection from '../editable-section.svelte';
  import FooterSocialIcon from '../footer-social-icon.svelte';

  interface Props {
    orgName: string;
    logoUrl?: string;
    footer: OrgLandingPageFooterConfig;
  }

  let { orgName, logoUrl, footer }: Props = $props();

  const displayFont = 'font-family: var(--landing-mono-family); letter-spacing: -0.035em;';
  const focus =
    'ui:rounded-sm ui:focus-visible:outline-2 ui:focus-visible:outline-offset-2 ui:focus-visible:outline-[var(--landing-bg)]';

  const tagline = $derived((footer.brand.tagline ?? '').trim());
  const copyright = $derived((footer.brand.copyright ?? '').trim());
  const bottomText = $derived((footer.bottom?.text ?? '').trim());
  const visibleBottomText = $derived(/test instance/i.test(bottomText) ? '' : bottomText);
  const bottomLinks = $derived(footer.bottom?.links ?? []);
</script>

<EditableLandingSection sectionKey="footer">
  <div class="ui:px-4 ui:pt-6 ui:pb-4 ui:md:px-6 ui:md:pb-6">
    <footer
      class="ui:mx-auto ui:max-w-[1180px] ui:rounded-3xl ui:bg-[var(--landing-fg)] ui:px-6 ui:py-12 ui:text-[var(--landing-bg)] ui:md:px-10 ui:md:py-16"
    >
      <div class="ui:grid ui:gap-12 ui:lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] ui:lg:gap-16">
        <div>
          <a
            href="/"
            class="ui:inline-flex ui:items-center ui:gap-3 ui:no-underline ui:text-[var(--landing-bg)] {focus}"
          >
            {#if logoUrl}
              <img src={logoUrl} alt="" class="ui:h-8 ui:w-8 ui:rounded-full ui:object-cover" />
            {/if}
            <span class="ui:text-xs ui:font-semibold ui:tracking-[0.16em] ui:uppercase">{orgName}</span>
          </a>
          {#if tagline}
            <p
              class="ui:mt-5 ui:max-w-[12em] ui:text-4xl ui:leading-[1.05] ui:font-medium ui:md:text-5xl"
              style={displayFont}
            >
              {tagline}
            </p>
          {/if}
          {#if copyright}
            <p class="ui:mt-6 ui:max-w-md ui:text-sm ui:leading-relaxed ui:text-[var(--landing-bg)]/75">{copyright}</p>
          {/if}
          {#if footer.brand.socials.length > 0}
            <ul class="ui:mt-6 ui:flex ui:list-none ui:flex-wrap ui:gap-2 ui:p-0">
              {#each footer.brand.socials as social (social.platform + social.href)}
                <li>
                  <a
                    href={safeHref(social.href)}
                    class="ui:inline-flex ui:size-9 ui:items-center ui:justify-center ui:rounded-full ui:text-[var(--landing-bg)] ui:no-underline ui:hover:bg-[var(--landing-bg)]/10 {focus}"
                    aria-label={social.platform}
                  >
                    <FooterSocialIcon platform={social.platform} class="ui:size-4" />
                  </a>
                </li>
              {/each}
            </ul>
          {/if}
        </div>

        {#if footer.columns.length > 0}
          <div class="ui:grid ui:grid-cols-2 ui:gap-8">
            {#each footer.columns as column (column.id)}
              <div>
                <h2 class="ui:m-0 ui:text-[11px] ui:font-semibold ui:tracking-[0.16em] ui:uppercase">
                  {column.heading}
                </h2>
                <ul class="ui:mt-4 ui:list-none ui:space-y-2 ui:p-0">
                  {#each column.links as link (link.id)}
                    <li>
                      <a
                        href={safeHref(link.href)}
                        class="ui:text-sm ui:text-[var(--landing-bg)]/85 ui:no-underline ui:hover:text-[var(--landing-bg)] {focus}"
                      >
                        {link.label}
                      </a>
                    </li>
                  {/each}
                </ul>
              </div>
            {/each}
          </div>
        {/if}
      </div>

      {#if visibleBottomText || bottomLinks.length > 0}
        <div
          class="ui:mt-12 ui:flex ui:flex-col ui:gap-3 ui:border-t ui:border-[var(--landing-bg)]/15 ui:pt-6 ui:text-xs ui:text-[var(--landing-bg)]/70 ui:sm:flex-row ui:sm:items-center ui:sm:justify-between"
        >
          {#if visibleBottomText}
            <p class="ui:m-0">{visibleBottomText}</p>
          {/if}
          {#if bottomLinks.length > 0}
            <ul class="ui:flex ui:list-none ui:flex-wrap ui:gap-x-5 ui:gap-y-2 ui:p-0">
              {#each bottomLinks as link (link.id)}
                <li>
                  <a
                    href={safeHref(link.href)}
                    class="ui:text-[var(--landing-bg)]/80 ui:no-underline ui:hover:text-[var(--landing-bg)] {focus}"
                  >
                    {link.label}
                  </a>
                </li>
              {/each}
            </ul>
          {/if}
        </div>
      {/if}
    </footer>
  </div>
</EditableLandingSection>
