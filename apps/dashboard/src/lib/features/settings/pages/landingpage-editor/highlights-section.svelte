<script lang="ts">
  import cloneDeep from 'lodash/cloneDeep';
  import set from 'lodash/set';
  import PlusIcon from '@lucide/svelte/icons/plus';
  import TrashIcon from '@lucide/svelte/icons/trash';
  import { t } from '$lib/utils/functions/translations';
  import { Button } from '@cio/ui/base/button';
  import * as Field from '@cio/ui/base/field';
  import { Input } from '@cio/ui/base/input';
  import { Switch } from '@cio/ui/base/switch';
  import { Textarea } from '@cio/ui/base/textarea';
  import type { OrgLandingPageHighlights, OrgLandingPageJson } from '$lib/utils/types/org';

  const MAX_ITEMS = 6;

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

  function ensureHighlights(): OrgLandingPageHighlights {
    if (settings.highlights) return settings.highlights;

    const highlights: OrgLandingPageHighlights = {
      enabled: true,
      heading: t.get('settings.landing_page.editor.highlights.heading_default'),
      description: '',
      items: []
    };

    settings = { ...settings, highlights };
    markDirty();

    return highlights;
  }

  function setEnabled(enabled: boolean) {
    setter({ ...ensureHighlights(), enabled }, 'highlights');
  }

  function addItem() {
    const current = ensureHighlights();
    if (current.items.length >= MAX_ITEMS) return;

    setter([...current.items, { title: '', description: '' }], 'highlights.items');
  }

  function removeItem(index: number) {
    const current = settings.highlights?.items ?? [];
    setter(
      current.filter((_, itemIndex) => itemIndex !== index),
      'highlights.items'
    );
  }
</script>

<Field.Group class="space-y-6">
  <Field.Set>
    <Field.Legend>{$t('settings.landing_page.editor.sections.highlights')}</Field.Legend>
    <Field.Description>{$t('settings.landing_page.editor.sections.highlights_desc')}</Field.Description>

    <div class="space-y-6">
      <Field.Field orientation="horizontal">
        <Switch
          checked={settings.highlights?.enabled ?? false}
          onCheckedChange={(checked) => setEnabled(checked === true)}
        />
        <Field.Label>{$t('settings.landing_page.editor.highlights.toggle')}</Field.Label>
      </Field.Field>

      {#if settings.highlights?.enabled}
        <Field.Field>
          <Field.Label>{$t('settings.landing_page.editor.highlights.heading')}</Field.Label>
          <Input
            value={settings.highlights.heading}
            placeholder={$t('settings.landing_page.editor.highlights.heading_placeholder')}
            oninput={(event) => setter(event.currentTarget.value, 'highlights.heading')}
          />
        </Field.Field>

        <Field.Field>
          <Field.Label>{$t('settings.landing_page.editor.highlights.description')}</Field.Label>
          <Textarea
            value={settings.highlights.description ?? ''}
            placeholder={$t('settings.landing_page.editor.highlights.description_placeholder')}
            oninput={(event) => setter(event.currentTarget.value, 'highlights.description')}
          />
        </Field.Field>

        {#each settings.highlights.items as item, index (index)}
          <Field.Group>
            <Field.Field>
              <div class="flex items-center justify-between gap-3">
                <Field.Label>{$t('settings.landing_page.editor.highlights.item_title')}</Field.Label>
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  onclick={() => removeItem(index)}
                  aria-label={$t('settings.landing_page.editor.highlights.remove')}
                >
                  <TrashIcon class="size-4" />
                </Button>
              </div>
              <Input
                value={item.title}
                oninput={(event) => setter(event.currentTarget.value, `highlights.items.${index}.title`)}
              />
            </Field.Field>
            <Field.Field>
              <Field.Label>{$t('settings.landing_page.editor.highlights.item_description')}</Field.Label>
              <Textarea
                value={item.description}
                oninput={(event) => setter(event.currentTarget.value, `highlights.items.${index}.description`)}
              />
            </Field.Field>
          </Field.Group>
        {/each}

        <Button
          type="button"
          variant="outline"
          onclick={addItem}
          disabled={settings.highlights.items.length >= MAX_ITEMS}
        >
          <PlusIcon class="size-4" />
          {$t('settings.landing_page.editor.highlights.add')}
        </Button>
        {#if settings.highlights.items.length >= MAX_ITEMS}
          <p class="ui:text-muted-foreground text-xs">{$t('settings.landing_page.editor.highlights.max_reached')}</p>
        {/if}
      {/if}
    </div>
  </Field.Set>
</Field.Group>
