import { cp, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

/** 記事の元画像を /posts/<slug>/<ファイル名> でも配信し、Hugo 時代の直リンクを維持する。 */
const originalImages = {
  name: 'original-images',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const content = new URL('./src/content/posts/', import.meta.url);
      const published = await readdir(new URL('posts/', dir), { withFileTypes: true });
      const sources = new Set(await readdir(content));
      await Promise.all(
        published
          .filter((entry) => entry.isDirectory() && sources.has(entry.name))
          .map((entry) =>
            cp(fileURLToPath(new URL(entry.name, content)), fileURLToPath(new URL(`posts/${entry.name}`, dir)), {
              recursive: true,
              filter: (path) => !/\.(mdx|DS_Store)$/.test(path),
            }),
          ),
      );
    },
  },
};

export default defineConfig({
  site: 'https://karamaru-alpha.com',
  // Hugo と同じ /posts/<slug>/ の URL を維持する
  trailingSlash: 'always',
  // Hugo が生成していたページのうち、移行後はなくなるもの
  redirects: {
    '/page/1/': '/',
    '/page/2/': '/',
    '/page/3/': '/',
    '/posts/page/1/': '/posts/',
    '/posts/page/2/': '/posts/',
    '/posts/page/3/': '/posts/',
    '/tags/': '/posts/',
    '/tags/page/1/': '/posts/',
    '/categories/': '/posts/',
    '/categories/page/1/': '/posts/',
    '/posts/docker-go-build-2025/': '/posts/docker-build-2025/',
  },
  integrations: [mdx(), originalImages],
  markdown: {
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark' },
      defaultColor: 'light-dark()',
      transformers: [
        {
          // ```diff {linenos=inline, class="small-font75"} の指定を引き継ぐ
          pre(node) {
            const meta = this.options.meta?.__raw ?? '';
            const size = meta.match(/small-font\d+/)?.[0];
            if (size) this.addClassToHast(node, size);
            if (meta.includes('linenos')) this.addClassToHast(node, 'linenos');
          },
        },
      ],
    },
  },
});
