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

<Story name="East River">
  <SankofaLandingPage
    {...mockProps}
    showCourses={false}
    orgName="East River"
    logoUrl=""
    navItems={[
      { label: 'The fellowship', href: '#about' },
      { label: 'The path', href: '#path' },
      { label: 'Partners', href: '#partners' }
    ]}
    authAction={{ label: 'Fellow log in', href: '/login' }}
    hero={{
      eyebrow: 'Ward 7, Washington DC. Ages 16 to 24.',
      heading: 'Build a business that lifts Ward 7.',
      subheading:
        'An 18 month fellowship for young people in Ward 7. Fellows build a venture that serves their community, learn the money skills that give it staying power, and work toward a $10,000 investment portfolio. Certifications are part of the path.',
      primaryAction: { label: 'See the path', href: '#path' },
      image: '',
      stats: [
        { label: 'Portfolio goal', value: '$10,000' },
        { label: 'Quarters', value: '6' },
        { label: 'Modules', value: '18' },
        { label: 'Sessions', value: 'One Saturday a month' },
        { label: 'Where', value: 'The Manifest Station' },
        { label: 'When', value: 'Jul 2026 to Dec 2027' }
      ]
    }}
    links={{
      enabled: true,
      heading: 'What fellows leave with',
      description: 'A venture, money skills, a portfolio, and certifications.',
      cards: [
        {
          icon: 'book-open',
          title: 'Certifications',
          description:
            'Industry credentials from partners like IBM SkillsBuild that you can put to work in your business.',
          href: '#partners'
        },
        {
          icon: 'life-buoy',
          title: 'Financial literacy',
          description: 'Money skills that give a venture staying power.',
          href: '#partners'
        }
      ]
    }}
    highlights={{
      enabled: true,
      heading: 'The path',
      description: 'Six quarters and 18 modules. We meet one Saturday a month at The Manifest Station.',
      items: [
        {
          title: 'Q1, Jul to Sep 2026. Gathering at The Station',
          description: 'Identity, foundations, and roots in Ward 7.'
        },
        { title: 'Q2, Oct to Dec 2026. Seeds and systems', description: 'Credit, ethics, and the first pitch.' }
      ]
    }}
    callout={{
      enabled: true,
      heading: 'Why East River',
      description:
        'East River is a fellowship for young people in Ward 7. Fellows build community impact businesses, learn financial literacy with staying power, and grow through youth empowerment. Certifications are part of the path.',
      quote: 'Build a business that stays in Ward 7.',
      quoteAttribution: 'East River Entrepreneur Fellowship',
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
        copyright: 'Operated by the East River Family Strengthening Collaborative.',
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
