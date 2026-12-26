import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getPosts } from '../lib/posts';

// Hugo と同じ /index.xml で配信し、既存の購読を維持する
export async function GET(context: APIContext) {
  const posts = await getPosts();
  return rss({
    title: 'からまるのブログ',
    description: 'からまるのブログの新着記事',
    site: context.site!,
    items: posts.map(({ id, data }) => ({
      title: data.title,
      description: data.description,
      pubDate: data.date,
      link: `/posts/${id}/`,
    })),
  });
}
