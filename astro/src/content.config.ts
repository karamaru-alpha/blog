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
      /** SNS で共有されたときの画像。なければサムネイルを使う */
      image: image().optional(),
      /** 一覧のサムネイル。なければ題名から生成する */
      thumbnail: image().optional(),
      /** サムネイルを切り抜く位置。CSS の object-position と同じ書き方をする */
      thumbnailPosition: z.string().optional(),
      /** サムネイルを生成するとき、右下に入れる文字 */
      label: z.string().optional(),
      /** サムネイルを生成するとき、題名を改行する位置を手で決めたい場合に、行ごとに書く */
      titleLines: z.array(z.string()).optional(),
      draft: z.boolean().default(false),
    }),
});

export const collections = { posts };
