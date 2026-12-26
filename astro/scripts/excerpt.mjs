/**
 * Hugo の記事本文から、一覧に出す紹介文を取り出す。
 * `<!--more-->` より前を使い、なければ最初の段落を使う。
 * @param {string} body frontmatter を除いた Markdown
 * @returns {string}
 */
export function excerpt(body) {
  const [intro, rest] = body.split('<!--more-->');
  const text = rest === undefined ? intro.trim().split(/\n\s*\n/)[0] : intro;
  return text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|`/g, '')
    .replace(/\\([*_])/g, '$1')
    .replace(/\s*\n\s*/g, ' ')
    .trim();
}
