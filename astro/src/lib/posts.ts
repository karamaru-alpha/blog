import { getCollection } from 'astro:content';

/** 公開する記事を新しい順に返す。 */
export async function getPosts() {
  const posts = await getCollection('posts', ({ data }) => !data.draft);
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

/** ビルド環境のタイムゾーンに左右されないよう、日本時間で整形する。 */
export function formatDate(date: Date): string {
  const format = new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' });
  return format.format(date);
}
