import { getTranslations, setRequestLocale } from 'next-intl/server';

import { getThemePage } from '@/core/theme';
import { DynamicPage, Section } from '@/shared/types/blocks/landing';
import { ShowcasesFlowDynamic } from '@/themes/default/blocks/showcases-flow-dynamic';

import { getLatestShowcases } from '@/shared/models/showcase';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function LandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations('landing');

  // Fetch showcases data server-side for faster initial render
  let initialShowcases: any[] = [];
  try {
    const rawShowcases = await getLatestShowcases({
      excludeTags: 'hairstyles',
      sortOrder: 'desc',
      limit: 20,
      type: 'image',
    });
    initialShowcases = rawShowcases
      .filter((item) => item.image)
      .map((item) => ({
        ...item,
        createdAt: item.createdAt.toISOString(),
      }));
  } catch (e) {
    // Database not available, continue with empty showcases
  }

  const showSections = [
    'hero',
    'showcases-flow',
    'features',
    'benefits',
    'usage',
    'faq',
    'cta',
  ];

  // build page sections
  const page: DynamicPage = {
    sections: showSections.reduce<Record<string, Section>>((acc, section) => {
      if (section === 'showcases-flow') {
        const sectionData = t.raw(section) as Section;
        acc[section] = {
          ...sectionData,
          component: (
            <ShowcasesFlowDynamic
              key="showcases-flow"
              id={sectionData.id}
              title={sectionData.title}
              description={sectionData.description}
              excludeTags="hairstyles"
              sortOrder="desc"
              hideCreateButton={true}
              initialItems={initialShowcases}
              type="image"
            />
          ),
        };
      } else {
        const sectionData = t.raw(section) as Section;
        // Skip sections that are explicitly hidden, null, or undefined
        if (
          sectionData &&
          typeof sectionData === 'object' &&
          sectionData.hidden !== true
        ) {
          acc[section] = sectionData;
        }
      }
      return acc;
    }, {}),
  };

  // FAQ JSON-LD for SEO
  const faqData = t.raw('faq') as {
    items?: Array<{ title: string; description: string }>;
  };
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: (faqData.items || []).map((item) => ({
      '@type': 'Question',
      name: item.title,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.description,
      },
    })),
  };

  // load page component
  const Page = await getThemePage('dynamic-page');

  const hasFaq =
    showSections.includes('faq') &&
    faqData.items &&
    faqData.items.length > 0;

  return (
    <>
      {hasFaq && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}
      <Page locale={locale} page={page} />
    </>
  );
}
