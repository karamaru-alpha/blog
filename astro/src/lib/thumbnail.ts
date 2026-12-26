import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { CollectionEntry } from 'astro:content';
import { loadDefaultJapaneseParser } from 'budoux';
import satori, { type Font } from 'satori';
import sharp from 'sharp';

const width = 1200;
const height = 675;
const lineHeight = 1.3;
const fontDir = join(process.cwd(), 'node_modules/@fontsource/dela-gothic-one');
const parser = loadDefaultJapaneseParser();

/** 文字の範囲ごとに分かれたフォントのうち、text に使うものだけを読み込む。 */
async function loadFonts(text: string): Promise<Font[]> {
  const css = await readFile(join(fontDir, 'index.css'), 'utf8');
  const codes = [...text].map((c) => c.codePointAt(0)!);
  const files = [...css.matchAll(/files\/([\w-]+)\.woff2\)[^}]*?unicode-range: ([^;]+);/g)]
    .filter(([, , ranges]) =>
      ranges.split(',').some((range) => {
        const [from, to = from] = range.trim().slice(2).split('-').map((v) => parseInt(v, 16));
        return codes.some((code) => code >= from && code <= to);
      }),
    )
    .map(([, file]) => file);
  return Promise.all(files.map(async (name) => ({ name, data: await readFile(join(fontDir, 'files', `${name}.woff2`)) })));
}

/** 文節に分ける。1行に収まらないほど長い文節は、文字の種類が変わる所でも分ける。 */
const splitPhrases = (text: string) =>
  parser.parse(text).flatMap((phrase) => (phrase.length > 9 ? phrase.split(/(?<=[ぁ-んァ-ヶー】])(?=[A-Za-z])|(?<=[a-z])(?=[ァ-ヶ])|(?<=[ぁ-ん】])(?=[ァ-ヶ一-龠])|(?=\()/) : phrase));

const box = (style: object, children?: unknown) => ({ type: 'div', props: { style: { display: 'flex', boxSizing: 'border-box', ...style }, children } });

/** 題名が枠に収まる、いちばん大きい文字の大きさを選ぶ。文字幅は大まかに見積もる。 */
function fitSize(phrases: string[], maxWidth: number, maxHeight: number) {
  const em = (phrase: string) => [...phrase].reduce((sum, c) => sum + (/[\x20-\x7e]/.test(c) ? 0.8 : 1), 0);
  for (let size = 100; size > 48; size -= 4) {
    let lines = 1;
    let used = 0;
    for (const width of phrases.map((phrase) => em(phrase) * size)) {
      if (used > 0 && used + width > maxWidth) {
        lines++;
        used = 0;
      }
      used += width;
    }
    const fits = phrases.every((phrase) => em(phrase) * size <= maxWidth);
    if (fits && lines * size * lineHeight <= maxHeight) return size;
  }
  return 48;
}

/** 画像がない記事のサムネイルを、手作りのサムネイルと同じ見た目で作る。 */
async function render({ title, titleLines, label }: CollectionEntry<'posts'>['data']) {
  const text = title.replace(/\p{Extended_Pictographic}/gu, '').trim();
  const fonts = await loadFonts(`${text}${label ?? ''}karamaru`);
  const face = await sharp(join(process.cwd(), 'src/assets/karamaru-face.webp')).resize(200).png().toBuffer();
  const phrases = titleLines ?? splitPhrases(text);
  const size = fitSize(phrases, 1050, 410);

  const svg = await satori(
    box({ width, height, padding: 32, background: '#333', color: '#fffdf8', fontFamily: fonts.map((f) => f.name).join(', ') }, [
      box({ flex: 1, position: 'relative', border: '6px solid #e8a860', padding: '20px 32px 150px', alignItems: 'center', justifyContent: 'center' }, [
        // 文節の途中で改行しないよう、文節ごとに分けて並べる
        box(
          { flexDirection: titleLines ? 'column' : 'row', flexWrap: titleLines ? 'nowrap' : 'wrap', alignItems: 'center', justifyContent: 'center', fontSize: size, lineHeight },
          phrases.map((phrase) => box({ whiteSpace: 'pre' }, phrase)),
        ),
        box({ position: 'absolute', left: 32, bottom: 28, alignItems: 'center', gap: 18, fontSize: 32 }, [
          { type: 'img', props: { src: `data:image/png;base64,${face.toString('base64')}`, width: 112, height: 112, style: { borderRadius: 56, border: '4px solid #fffdf8' } } },
          'karamaru',
        ]),
        label && box({ position: 'absolute', right: 32, bottom: 28, height: 112, padding: '0 36px', alignItems: 'center', background: '#ffdb5c', color: '#17191a', fontSize: 52 }, label),
      ]),
    ]) as Parameters<typeof satori>[0],
    { width, height, fonts },
  );
  return sharp(Buffer.from(svg));
}

type Post = CollectionEntry<'posts'>;

const formats = {
  /** 一覧用 */
  'generated.webp': async (data: Post['data']) => (await render(data)).resize(768).webp({ quality: 85 }).toBuffer(),
  /** SNS で共有されたときの画像用 */
  'generated.jpg': async (data: Post['data']) => (await render(data)).jpeg({ quality: 88 }).toBuffer(),
};
export type FileName = keyof typeof formats;
export const fileNames = Object.keys(formats) as FileName[];

const cache = new Map<string, Promise<Buffer>>();

/** 生成した画像を返す。ビルド中は同じ画像を使い回す。 */
export function generate({ id, data }: Post, file: FileName): Promise<Buffer> {
  const key = JSON.stringify([id, file, data.title, data.titleLines, data.label]);
  const image = cache.get(key) ?? formats[file](data);
  cache.set(key, image);
  return image;
}

/** 生成した画像の URL を返す。絵が変わったときに古いキャッシュが使われないよう、内容のハッシュを付ける。 */
export async function generatedUrl(post: Post, file: FileName) {
  const hash = createHash('sha256').update(await generate(post, file)).digest('hex').slice(0, 8);
  return `/posts/${post.id}/${file}?v=${hash}`;
}
