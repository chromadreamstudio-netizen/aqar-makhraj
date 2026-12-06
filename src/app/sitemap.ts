import type { MetadataRoute } from 'next';

const BASE_URL = 'https://aqarmakhraj.com';
const LAST_MODIFIED = '2026-12-06';

export default function sitemap(): MetadataRoute.Sitemap {
  const routes: Array<{
    path: string;
    priority: number;
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
  }> = [
    { path: '', priority: 1.0, changeFrequency: 'daily' },
    { path: '/explore', priority: 0.95, changeFrequency: 'daily' },
    { path: '/services', priority: 0.9, changeFrequency: 'weekly' },
    { path: '/services/snagging', priority: 0.9, changeFrequency: 'weekly' },
    { path: '/group-buying', priority: 0.9, changeFrequency: 'weekly' },
    { path: '/verify', priority: 0.85, changeFrequency: 'weekly' },
    { path: '/ai-advisor', priority: 0.85, changeFrequency: 'weekly' },
    { path: '/opportunities', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/swap', priority: 0.75, changeFrequency: 'weekly' },
    { path: '/b2b', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/pricing', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/add', priority: 0.75, changeFrequency: 'monthly' },
    { path: '/privacy', priority: 0.3, changeFrequency: 'yearly' },
    { path: '/terms', priority: 0.3, changeFrequency: 'yearly' },
  ];

  return routes.map((route) => ({
    url: `${BASE_URL}${route.path}`,
    lastModified: LAST_MODIFIED,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}