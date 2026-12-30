UPDATE "organization"
SET "landingpage" = jsonb_set(
  jsonb_set(
    jsonb_set(
      jsonb_set(
        jsonb_set(
          "landingpage",
          '{footer,columns}',
          CASE
            WHEN jsonb_typeof("landingpage" -> 'footer' -> 'columns') = 'array' THEN (
              SELECT COALESCE(jsonb_agg(
                CASE
                  WHEN column_value ->> 'id' = 'partners'
                    OR COALESCE(column_value ->> 'heading', '') ~* '^partners?$'
                    OR COALESCE(column_value ->> 'heading', '') = 'Certifications fellows earn'
                    OR COALESCE(column_value ->> 'heading', '') = 'Operated by the Washington DC Economic Partnership'
                  THEN jsonb_set(
                    jsonb_set(
                      jsonb_set(
                        column_value,
                        '{heading}',
                        '"Operated by the Washington DC Economic Partnership"'::jsonb
                      ),
                      '{description}',
                      '"Operated by the Washington DC Economic Partnership"'::jsonb
                    ),
                    '{links}',
                    (
                      SELECT COALESCE(jsonb_agg(link_value), '[]'::jsonb)
                      FROM jsonb_array_elements(
                        CASE
                          WHEN jsonb_typeof(column_value -> 'links') = 'array' THEN column_value -> 'links'
                          ELSE '[]'::jsonb
                        END
                      ) AS link_value
                      WHERE COALESCE(link_value ->> 'id', '') NOT IN ('ibm', 'everfi', 'bplusb')
                        AND COALESCE(link_value ->> 'label', '') !~* 'IBM SkillsBuild|EVERFI|Builders \+ Backers|Builders and Backers'
                        AND COALESCE(link_value ->> 'image', '') !~* 'ibm-skillsbuild|everfi|builders-and-backers'
                        AND COALESCE(link_value ->> 'href', '') !~* 'skillsbuild\.org|everfi\.com|buildersandbackers'
                    )
                  )
                  WHEN jsonb_typeof(column_value -> 'links') = 'array' THEN
                    jsonb_set(
                      column_value,
                      '{links}',
                      (
                        SELECT COALESCE(jsonb_agg(link_value), '[]'::jsonb)
                        FROM jsonb_array_elements(column_value -> 'links') AS link_value
                        WHERE COALESCE(link_value ->> 'id', '') NOT IN ('ibm', 'everfi', 'bplusb')
                          AND COALESCE(link_value ->> 'label', '') !~* 'IBM SkillsBuild|EVERFI|Builders \+ Backers|Builders and Backers'
                          AND COALESCE(link_value ->> 'image', '') !~* 'ibm-skillsbuild|everfi|builders-and-backers'
                          AND COALESCE(link_value ->> 'href', '') !~* 'skillsbuild\.org|everfi\.com|buildersandbackers'
                      )
                    )
                  ELSE column_value
                END
              ), '[]'::jsonb)
              FROM jsonb_array_elements("landingpage" -> 'footer' -> 'columns') AS column_value
            )
            ELSE COALESCE("landingpage" -> 'footer' -> 'columns', '[]'::jsonb)
          END
        ),
        '{navItems}',
        CASE
          WHEN jsonb_typeof("landingpage" -> 'navItems') = 'array' THEN (
            SELECT COALESCE(jsonb_agg(item_value), '[]'::jsonb)
            FROM jsonb_array_elements("landingpage" -> 'navItems') AS item_value
            WHERE COALESCE(item_value ->> 'href', '') <> '#partners'
          )
          ELSE COALESCE("landingpage" -> 'navItems', '[]'::jsonb)
        END
      ),
      '{callout,action}',
      CASE
        WHEN "landingpage" -> 'callout' -> 'action' ->> 'label' IN ('Meet the partners', 'See the certifications')
          OR "landingpage" -> 'callout' -> 'action' ->> 'href' = '#partners'
        THEN '{"label":"See the path","href":"#path"}'::jsonb
        ELSE COALESCE("landingpage" -> 'callout' -> 'action', 'null'::jsonb)
      END
    ),
    '{links,cards}',
    CASE
      WHEN jsonb_typeof("landingpage" -> 'links' -> 'cards') = 'array' THEN (
        SELECT COALESCE(jsonb_agg(
          CASE
            WHEN COALESCE(card_value ->> 'description', '') ~* 'Builders \+ Backers|Builders and Backers'
            THEN jsonb_set(
              jsonb_set(card_value, '{description}', '"A business built to make a difference in Ward 7."'::jsonb),
              '{href}',
              CASE WHEN card_value ->> 'href' = '#partners' THEN '"#path"'::jsonb ELSE COALESCE(card_value -> 'href', 'null'::jsonb) END
            )
            WHEN COALESCE(card_value ->> 'description', '') ~* 'EVERFI'
            THEN jsonb_set(
              jsonb_set(
                card_value,
                '{description}',
                '"Financial literacy that gives your venture staying power."'::jsonb
              ),
              '{href}',
              CASE WHEN card_value ->> 'href' = '#partners' THEN '"#path"'::jsonb ELSE COALESCE(card_value -> 'href', 'null'::jsonb) END
            )
            WHEN COALESCE(card_value ->> 'description', '') ~* 'IBM SkillsBuild|SkillsBuild|partners like IBM'
            THEN jsonb_set(
              jsonb_set(
                card_value,
                '{description}',
                '"Industry certifications fellows can put to work in a business."'::jsonb
              ),
              '{href}',
              CASE WHEN card_value ->> 'href' = '#partners' THEN '"#path"'::jsonb ELSE COALESCE(card_value -> 'href', 'null'::jsonb) END
            )
            WHEN card_value ->> 'href' = '#partners'
            THEN jsonb_set(card_value, '{href}', '"#path"'::jsonb)
            ELSE card_value
          END
        ), '[]'::jsonb)
        FROM jsonb_array_elements("landingpage" -> 'links' -> 'cards') AS card_value
      )
      ELSE COALESCE("landingpage" -> 'links' -> 'cards', '[]'::jsonb)
    END
  ),
  '{footer,brand,copyright}',
  '"Operated by the Washington DC Economic Partnership"'::jsonb
)
WHERE (
  "id" = '2ef33d04-7131-47e4-a493-25729c2849aa'
  OR "siteName" IN ('east-river', 'sankofa-futures')
)
AND "landingpage" IS NOT NULL;
