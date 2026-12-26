import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
  loader: glob({ base: './src/content/posts', pattern: '*/index.mdx', generateId: ({ entry }) => entry.split('/')[0] }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      description: z.string(),
      /** SNS で共有されたときの画像。一覧のサムネイルにも使う */
      image: image().optional(),
      /** 一覧だけに使うサムネイル */
      thumbnail: image().optional(),
      /** 画像がない記事のサムネイルを生成するとき、右下に入れる文字 */
      label: z.string().optional(),
      draft: z.boolean().default(false),
    }),
});

export const collections = { posts };
