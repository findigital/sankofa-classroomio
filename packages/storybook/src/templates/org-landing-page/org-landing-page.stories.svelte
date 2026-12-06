<script module>
  import { defineMeta } from '@storybook/addon-svelte-csf';
  import {
    MinimalLandingPage,
    BoldLandingPage,
    ClassicLandingPage,
    SaasLandingPage,
    TechLandingPage,
    StudioLandingPage,
    CorporateLandingPage,
    TerminalLandingPage,
    EditorialLandingPage,
    SankofaLandingPage,
    VibrantLandingPage,
    QuartzLandingPage,
    mockOrgLandingPageProps as mockProps
  } from '@cio/ui/custom/org-landing-page';

  const { Story } = defineMeta({
    title: 'Templates/Org Landing Page',
    parameters: {
      layout: 'fullscreen'
    },
    tags: ['autodocs']
  });

  /** Example of overriding UI chrome labels (e.g. via the dashboard's translations). */
  const localizedLabels = {
    catalogEyebrow: 'Catálogo',
    catalogHeading: 'Programas que empiezan esta temporada.',
    catalogDescription:
      'Cohortes y a tu propio ritmo — cada programa termina con un proyecto revisado y un certificado.',
    browseCoursesLabel: 'Ver todos →',
    enrollLabel: 'Inscribirme',
    freeLabel: 'Gratis',
    featuredLabel: 'Destacado',
    filterAllLabel: 'Todos',
    startCourseLabel: 'Empezar curso',
    resourcesEyebrow: 'Recursos',
    embedEyebrow: 'Integración',
    calloutEyebrow: 'Cuando quieras',
    learnMoreLabel: 'Visitar',
    learningPathsHeading: 'Rutas de aprendizaje',
    browseLearningPathsLabel: 'Ver más rutas de aprendizaje',
    learningPathLabel: 'Ruta de aprendizaje',
    learningPathCourseCountLabel: (n) => (n === 1 ? '1 curso' : `${n} cursos`),
    learningPathHoursLabel: (hours) => (hours === 1 ? '1 hora' : `${hours} horas`),
    learningPathCertificateLabel: 'Certificado',
    lessonsLabel: (n) => (n === 1 ? '1 lección' : `${n} lecciones`),
    exercisesLabel: (n) => (n === 1 ? '1 ejercicio' : `${n} ejercicios`),
    enrolledLabel: (n) => `${n.toLocaleString()} inscritos`
  };
</script>

<Story name="Minimal">
  <MinimalLandingPage {...mockProps} />
</Story>

<Story name="Bold">
  <BoldLandingPage {...mockProps} />
</Story>

<Story name="Classic">
  <ClassicLandingPage {...mockProps} />
</Story>

<Story name="SaaS">
  <SaasLandingPage {...mockProps} />
</Story>

<Story name="Tech">
  <TechLandingPage {...mockProps} />
</Story>

<Story name="Studio">
  <StudioLandingPage {...mockProps} />
</Story>

<Story name="Corporate">
  <CorporateLandingPage {...mockProps} />
</Story>

<Story name="Terminal">
  <TerminalLandingPage {...mockProps} />
</Story>

<Story name="Editorial">
  <EditorialLandingPage {...mockProps} />
</Story>

<Story name="Sankofa">
  <SankofaLandingPage
    {...mockProps}
    showCourses={false}
    orgName="Sankofa Futures"
    logoUrl=""
    navItems={[
      { label: 'The fellowship', href: '#about' },
      { label: 'The path', href: '#path' },
      { label: 'Partners', href: '#partners' }
    ]}
    authAction={{ label: 'Log in', href: '/login' }}
    hero={{
      eyebrow: 'Ward 7, DC · The Manifest Station',
      heading: 'Sankofa Futures',
      subheading: 'A fellowship for what comes next.\n\nAn 18-month Afrofuturist AI and business incubator fellowship.',
      primaryAction: { label: 'Learn about the fellowship', href: '#about' },
      image: '',
      stats: [
        { label: 'Investment portfolio', value: '$10,000' },
        { label: 'Quarters', value: '6' },
        { label: 'Modules', value: '18' },
        { label: 'Saturday sessions', value: 'Monthly' },
        { label: 'The Manifest Station', value: 'Jul 2026 – Dec 2027' }
      ]
    }}
    links={{
      enabled: true,
      heading: 'What fellows leave with',
      description: 'Certifications, money skills, a venture, and a portfolio.',
      cards: [
        {
          icon: 'book-open',
          title: 'AI certifications',
          description: 'Core AI courses and digital credentials.',
          href: '#partners'
        },
        {
          icon: 'life-buoy',
          title: 'Financial literacy',
          description: 'Money, banking, and credit.',
          href: '#partners'
        }
      ]
    }}
    highlights={{
      enabled: true,
      heading: 'Six quarters. Eighteen modules.',
      description: 'Monthly Saturday sessions from July 2026 through December 2027.',
      items: [
        {
          title: 'Q1, Jul to Sep 2026. Gathering at The Station',
          description: 'Identity, foundations, and the Sankofa principle.'
        },
        { title: 'Q2, Oct to Dec 2026. Seeds and systems', description: 'Credit, ethics, and the first pitch.' }
      ]
    }}
    callout={{
      enabled: true,
      heading: 'Why Sankofa',
      description:
        'Sankofa is an Akan word that means "go back and get it." The idea is that you build the future best when you know where you come from.',
      quote: 'It is not wrong to go back for what you forgot.',
      quoteAttribution: 'Akan proverb',
      action: { label: 'Meet the partners', href: '#partners' }
    }}
    audiences={{
      apply: {
        enabled: true,
        label: 'Apply',
        heading: 'Apply for the next cohort',
        blurb: 'For ages 16 to 24. Eighteen months, one Saturday a month at The Manifest Station.',
        cta: 'Start your application',
        pendingHeading: 'The next cohort opens soon',
        pendingBlurb: "Applications aren't open yet."
      },
      mentor: {
        enabled: true,
        label: 'Mentor',
        heading: 'Become a mentor',
        blurb: 'Help a fellow build their first venture. Share what you know, one Saturday at a time.',
        cta: 'Mentor with us',
        pendingHeading: 'Mentoring opens soon',
        pendingBlurb: "We're not matching mentors yet."
      }
    }}
    footer={{
      brand: {
        tagline: "Rooted in Ward 7. Building what's next.",
        copyright: 'Sankofa Futures is operated by the East River Family Strengthening Collaborative.',
        socials: []
      },
      columns: [
        {
          id: 'partners',
          heading: 'Partners',
          links: [
            {
              id: 'ibm',
              label: 'IBM SkillsBuild',
              href: 'https://skillsbuild.org',
              image: '/landing/partners/ibm-skillsbuild.svg'
            },
            { id: 'everfi', label: 'EVERFI', href: 'https://everfi.com', image: '/landing/partners/everfi.svg' }
          ]
        }
      ]
    }}
  />
</Story>

<Story name="Vibrant">
  <VibrantLandingPage {...mockProps} />
</Story>

<!--
  Demonstrates the OrgLandingPageLabels override surface. Every UI-chrome
  string is replaced via the `labels` prop; per-template defaults disappear.
-->
<Story name="Editorial (localized labels)">
  <EditorialLandingPage {...mockProps} labels={localizedLabels} />
</Story>

<Story name="Quartz">
  <QuartzLandingPage {...mockProps} authAction={{ label: 'Continue', href: '#signin' }} />
</Story>
