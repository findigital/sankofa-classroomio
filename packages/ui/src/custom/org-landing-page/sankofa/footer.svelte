<script lang="ts">
  import type { OrgLandingPageFooterConfig } from '../types';
  import { safeHref } from '../safe-href';
  import EditableLandingSection from '../editable-section.svelte';
  import FooterSocialIcon from '../footer-social-icon.svelte';
  import { EastRiverWordmark } from '../../east-river-wordmark';

  interface Props {
    orgName: string;
    logoUrl?: string;
    footer: OrgLandingPageFooterConfig;
  }

  let { footer }: Props = $props();

  const displayFont =
    'font-family: var(--landing-mono-family); letter-spacing: var(--landing-heading-tracking); font-weight: var(--landing-heading-weight);';
  const focus =
    'ui:rounded-sm ui:focus-visible:outline-2 ui:focus-visible:outline-offset-2 ui:focus-visible:outline-[var(--landing-bg)]';

  const tagline = $derived((footer.brand.tagline ?? '').trim());
  const copyright = $derived((footer.brand.copyright ?? '').trim());
  const bottomText = $derived((footer.bottom?.text ?? '').trim());
  const visibleBottomText = $derived(/test instance/i.test(bottomText) ? '' : bottomText);
  const bottomLinks = $derived(footer.bottom?.links ?? []);
</script>

<EditableLandingSection sectionKey="footer">
  <footer class="ui:bg-[var(--landing-fg)] ui:px-5 ui:pt-16 ui:pb-8 ui:text-[var(--landing-bg)] ui:md:px-8 ui:md:pt-24">
    <div class="ui:mx-auto ui:max-w-[1180px]">
      <div class="ui:grid ui:gap-12 ui:lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] ui:lg:gap-16">
        <div>
          <a
            href="/"
            class="ui:inline-flex ui:items-center ui:gap-3 ui:no-underline ui:text-[var(--landing-bg)] {focus}"
          >
            <EastRiverWordmark tone="onDark" />
          </a>
          {#if tagline}
            <p class="ui:mt-8 ui:max-w-[12em] ui:text-4xl ui:leading-[1] ui:md:text-6xl" style={displayFont}>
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
                <h2
                  class="ui:m-0 ui:border-t ui:border-[var(--landing-bg)]/25 ui:pt-4 ui:text-[12px] ui:font-bold ui:tracking-[0.18em] ui:uppercase ui:text-[#FFB81F]"
                >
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
          class="ui:mt-16 ui:flex ui:flex-col ui:gap-3 ui:border-t ui:border-[var(--landing-bg)]/15 ui:pt-6 ui:text-xs ui:text-[var(--landing-bg)]/70 ui:sm:flex-row ui:sm:items-center ui:sm:justify-between"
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
    </div>
  </footer>
</EditableLandingSection>
