import type { APIContext, InferGetStaticPropsType } from 'astro';
import { getPosts } from '../../../lib/posts';
import { formats } from '../../../lib/thumbnail';

export async function getStaticPaths() {
  const posts = (await getPosts()).filter(({ data }) => !data.image && !data.thumbnail);
  const files = Object.keys(formats) as (keyof typeof formats)[];
  return posts.flatMap((post) => files.map((file) => ({ params: { slug: post.id, file }, props: { post, file } })));
}

export async function GET({ props }: APIContext<InferGetStaticPropsType<typeof getStaticPaths>>) {
  return new Response(new Uint8Array(await formats[props.file](props.post.data)));
}
