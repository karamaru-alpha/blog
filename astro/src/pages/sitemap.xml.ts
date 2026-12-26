import type { APIContext } from 'astro';
import { getPosts } from '../lib/posts';

// Hugo と同じ /sitemap.xml で配信する
export async function GET({ site }: APIContext) {
  const posts = await getPosts();
  const latest = posts[0]?.data.date;
  const pages = [
    { path: '/', date: latest },
    { path: '/posts/', date: latest },
    ...posts.map(({ id, data }) => ({ path: `/posts/${id}/`, date: data.date })),
  ];
  const urls = pages.map(({ path, date }) => `<url><loc>${new URL(path, site)}</loc>${date ? `<lastmod>${date.toISOString()}</lastmod>` : ''}</url>`);
  return new Response(
    `<?xml version="1.0" encoding="utf-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
}
