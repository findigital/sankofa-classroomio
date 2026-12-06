<script lang="ts">
  import cloneDeep from 'lodash/cloneDeep';
  import set from 'lodash/set';
  import { t } from '$lib/utils/functions/translations';
  import * as Field from '@cio/ui/base/field';
  import { Input } from '@cio/ui/base/input';
  import { Switch } from '@cio/ui/base/switch';
  import { Textarea } from '@cio/ui/base/textarea';
  import type { OrgLandingPageAudienceEntry, OrgLandingPageAudiences, OrgLandingPageJson } from '$lib/utils/types/org';

  interface Props {
    settings: OrgLandingPageJson;
    markDirty: () => void;
  }

  let { settings = $bindable(), markDirty }: Props = $props();

  function setter(value: unknown, setterKey: string) {
    if (typeof value === 'undefined') return;

    const nextSettings = cloneDeep(settings);
    set(nextSettings, setterKey, value);
    settings = nextSettings;
    markDirty();
  }

  function defaultEntry(key: 'apply' | 'mentor'): OrgLandingPageAudienceEntry {
    const labelKey =
      key === 'apply'
        ? 'settings.landing_page.editor.audiences.apply_label_default'
        : 'settings.landing_page.editor.audiences.mentor_label_default';

    return { enabled: false, label: t.get(labelKey) };
  }

  function entry(key: 'apply' | 'mentor'): OrgLandingPageAudienceEntry {
    return settings.audiences?.[key] ?? defaultEntry(key);
  }

  function writeEntry(key: 'apply' | 'mentor', next: OrgLandingPageAudienceEntry) {
    const audiences: OrgLandingPageAudiences = {
      ...settings.audiences,
      [key]: next
    };
    setter(audiences, 'audiences');
  }
</script>

<Field.Group class="space-y-6">
  <Field.Set>
    <Field.Legend>{$t('settings.landing_page.editor.sections.audiences')}</Field.Legend>
    <Field.Description>{$t('settings.landing_page.editor.sections.audiences_desc')}</Field.Description>
  </Field.Set>

  {#each ['apply', 'mentor'] as key (key)}
    {@const audienceKey = key as 'apply' | 'mentor'}
    {@const current = entry(audienceKey)}
    <Field.Separator />
    <Field.Set>
      <Field.Legend>
        {$t(
          audienceKey === 'apply'
            ? 'settings.landing_page.editor.audiences.apply_legend'
            : 'settings.landing_page.editor.audiences.mentor_legend'
        )}
      </Field.Legend>
      <Field.Field orientation="horizontal">
        <Switch
          checked={current.enabled !== false && Boolean(settings.audiences?.[audienceKey])}
          onCheckedChange={(checked) => writeEntry(audienceKey, { ...current, enabled: checked === true })}
        />
        <Field.Label>{$t('settings.landing_page.editor.audiences.toggle')}</Field.Label>
      </Field.Field>
      <Field.Group>
        <Field.Field>
          <Field.Label>{$t('settings.landing_page.editor.audiences.label')}</Field.Label>
          <Input
            value={current.label}
            oninput={(event) => writeEntry(audienceKey, { ...entry(audienceKey), label: event.currentTarget.value })}
          />
        </Field.Field>
        <Field.Field>
          <Field.Label>{$t('settings.landing_page.editor.audiences.heading')}</Field.Label>
          <Input
            value={current.heading ?? ''}
            oninput={(event) => writeEntry(audienceKey, { ...entry(audienceKey), heading: event.currentTarget.value })}
          />
        </Field.Field>
        <Field.Field>
          <Field.Label>{$t('settings.landing_page.editor.audiences.blurb')}</Field.Label>
          <Textarea
            value={current.blurb ?? ''}
            oninput={(event) => writeEntry(audienceKey, { ...entry(audienceKey), blurb: event.currentTarget.value })}
          />
        </Field.Field>
        <Field.Field>
          <Field.Label>{$t('settings.landing_page.editor.audiences.cta')}</Field.Label>
          <Input
            value={current.cta ?? ''}
            oninput={(event) => writeEntry(audienceKey, { ...entry(audienceKey), cta: event.currentTarget.value })}
          />
        </Field.Field>
        <Field.Field>
          <Field.Label>{$t('settings.landing_page.editor.audiences.href')}</Field.Label>
          <Input
            value={current.href ?? ''}
            placeholder={audienceKey === 'apply' ? '/apply' : '/mentor'}
            oninput={(event) => writeEntry(audienceKey, { ...entry(audienceKey), href: event.currentTarget.value })}
          />
          <Field.Description>{$t('settings.landing_page.editor.audiences.href_hint')}</Field.Description>
        </Field.Field>
        <Field.Field>
          <Field.Label>{$t('settings.landing_page.editor.audiences.pending_heading')}</Field.Label>
          <Input
            value={current.pendingHeading ?? ''}
            oninput={(event) =>
              writeEntry(audienceKey, { ...entry(audienceKey), pendingHeading: event.currentTarget.value })}
          />
        </Field.Field>
        <Field.Field>
          <Field.Label>{$t('settings.landing_page.editor.audiences.pending_blurb')}</Field.Label>
          <Textarea
            value={current.pendingBlurb ?? ''}
            oninput={(event) =>
              writeEntry(audienceKey, { ...entry(audienceKey), pendingBlurb: event.currentTarget.value })}
          />
        </Field.Field>
      </Field.Group>
    </Field.Set>
  {/each}
</Field.Group>
