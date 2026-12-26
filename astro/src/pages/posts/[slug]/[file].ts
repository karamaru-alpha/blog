import type { APIContext, InferGetStaticPropsType } from 'astro';
import { getPosts } from '../../../lib/posts';
import { fileNames, generate } from '../../../lib/thumbnail';

export async function getStaticPaths() {
  const posts = (await getPosts()).filter(({ data }) => !data.thumbnail);
  return posts.flatMap((post) => fileNames.map((file) => ({ params: { slug: post.id, file }, props: { post, file } })));
}

export async function GET({ props }: APIContext<InferGetStaticPropsType<typeof getStaticPaths>>) {
  return new Response(new Uint8Array(await generate(props.post, props.file)));
}
