// Hugo の記事を Astro 用の MDX に変換する。
// 使い方: pnpm convert <slug>...
import { cp, readFile, rm, writeFile } from 'node:fs/promises';
import { excerpt } from './excerpt.mjs';

const slugs = process.argv.slice(2);
if (slugs.length === 0 || slugs.some((slug) => !/^[\w-]+$/.test(slug))) {
  console.error('使い方: pnpm convert <slug>...');
  process.exit(1);
}

const components = { figure: 'Figure', slide: 'Slide', x: 'Tweet', youtube: 'YouTube', details: 'Details' };

function convertText(text) {
  return text
    .replace(/^<!--more-->\n+/m, '')
    // 目次はレイアウト側で表示する
    .replace(/^(?:\*\*目次\*\*\n+)?\{\{<\s*toc\s*>\}\}\n+/gm, '')
    // MDX ではタグとして解釈される「<」を文字として残す
    .replace(/(?<!\{\{)<(?![a-zA-Z/])/g, '\\<')
    .replace(/!\[([^\]]*)\]\((?:\.\/)?([^)]+)\)/g, (_, alt, src) => {
      const isFileName = /\.(png|jpe?g|gif|webp)$/.test(alt);
      return `\n\n<Figure src="${src}"${alt && !isFileName ? ` alt="${alt}"` : ''} />\n\n`;
    })
    .replace(/\{\{<\s*(\/?)\s*(\w+)\s*(.*?)\s*>\}\}/g, (raw, close, name, attrs) => {
      const tag = components[name];
      if (!tag) throw new Error(`未対応のショートコード: ${raw}`);
      if (close) return `\n\n</${tag}>\n\n`;
      if (name === 'youtube' && !attrs.includes('=')) attrs = `id="${attrs.replaceAll('"', '')}"`;
      return `\n\n<${tag}${attrs ? ` ${attrs}` : ''}${name === 'details' ? '' : ' /'}>\n\n`;
    })
    .replace(/\n{3,}/g, '\n\n');
}

function convertBody(body) {
  // コードブロックの中は書き換えない
  return body
    .split(/(^```[\s\S]*?^```$)/m)
    .map((part, i) => (i % 2 ? part.replace(/^```t /, '```txt ') : convertText(part)))
    .join('');
}

for (const slug of slugs) {
  const from = new URL(`../../content/posts/${slug}/`, import.meta.url);
  const to = new URL(`../src/content/posts/${slug}/`, import.meta.url);
  const source = await readFile(new URL('index.md', from), 'utf8');
  const [, frontmatter, body] = source.match(/^---\n([\s\S]*?)^---\n([\s\S]*)$/m);

  const meta = frontmatter.replace(/^image: "(?!\.\/)/m, 'image: "./');
  const description = `description: ${JSON.stringify(excerpt(body))}\n`;
  await cp(from, to, { recursive: true });
  await rm(new URL('index.md', to));
  await writeFile(new URL('index.mdx', to), `---\n${meta}${description}---\n\n${convertBody(body).trim()}\n`);
}
console.log(`${slugs.length} 本を変換しました`);
