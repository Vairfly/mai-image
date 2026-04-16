import { MetadataRoute } from 'next';

import { envConfigs } from '@/config';
import { locales, defaultLocale } from '@/config/locale';
import { getPosts } from '@/shared/models/post';

const appUrl = envConfigs.app_url;

// Static public pages (exclude admin/auth/settings/activity)
const staticPages = [
  '',
  '/pricing',
  '/blog',
  '/showcases',
  '/prompts',
  '/ai-image-generator',
  '/ai-video-generator',
  '/ai-music-generator',
  '/hairstyles',
  '/updates',
];

function buildUrl(path: string, locale: string): string {
  const localePath = locale === defaultLocale ? '' : `/${locale}`;
  return `${appUrl}${localePath}${path}`;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];

  // Static pages for all locales
  for (const path of staticPages) {
    const alternates: Record<string, string> = {};
    for (const locale of locales) {
      alternates[locale] = buildUrl(path, locale);
    }
    alternates['x-default'] = buildUrl(path, defaultLocale);

    entries.push({
      url: buildUrl(path, defaultLocale),
      lastModified: new Date(),
      changeFrequency: path === '' ? 'daily' : 'weekly',
      priority: path === '' ? 1.0 : path === '/pricing' ? 0.9 : 0.8,
      alternates: { languages: alternates },
    });
  }

  // Dynamic blog posts
  try {
    const posts = await getPosts({ status: 'published', limit: 1000 });
    for (const post of posts) {
      if (!post.slug) continue;
      const path = `/blog/${post.slug}`;
      const alternates: Record<string, string> = {};
      for (const locale of locales) {
        alternates[locale] = buildUrl(path, locale);
      }
      alternates['x-default'] = buildUrl(path, defaultLocale);

      entries.push({
        url: buildUrl(path, defaultLocale),
        lastModified: post.updatedAt || post.createdAt || new Date(),
        changeFrequency: 'monthly',
        priority: 0.7,
        alternates: { languages: alternates },
      });
    }
  } catch {
    // DB not available, skip dynamic posts
  }

  return entries;
}
