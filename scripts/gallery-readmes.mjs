import assert from 'node:assert/strict';
import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const groups = [
  { id: 'action-and-fantasy', en: 'Action and fantasy', zh: '动作与奇幻', categories: ['action', 'fantasy', 'horror'] },
  { id: 'animation-and-games', en: 'Animation and games', zh: '动画与游戏', categories: ['animation', 'anime', 'gameplay'] },
  { id: 'short-films-and-dialogue', en: 'Short films and dialogue', zh: '短片与对白', categories: ['short-films', 'dialogue', 'vlog'] },
  { id: 'comedy', en: 'Comedy', zh: '喜剧', categories: ['comedy'] },
  { id: 'commercials-fashion-and-music', en: 'Commercials, fashion and music', zh: '广告、时尚与音乐', categories: ['advertising', 'fashion', 'music-video', 'dance'] },
];

const site = 'https://beatapi.io';
const tracking = '?utm_source=github&utm_medium=referral&utm_campaign=awesome-magi-2-prompts';
const issue = 'https://github.com/BeatAPI/awesome-magi-2-prompts/issues/new?template=submit-a-case.yml';

function gallery(language) {
  return site + (language === 'zh' ? '/zh' : '') + '/magi-2-prompts' + tracking;
}

function apiPage(language) {
  return site + (language === 'zh' ? '/zh' : '') + '/magi-2-api' + tracking;
}

function detail(item, language) {
  return site + (language === 'zh' ? '/zh' : '') + '/prompts/magi-2/' + item.slug + '-' + item.publicId + tracking;
}

function escapeHtml(text) {
  return String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function tile(item, language) {
  const zh = language === 'zh';
  const title = escapeHtml(item.title[language]);
  const page = detail(item, language);
  const promptPath = './prompts/' + item.slug + '.md';
  const author = '<a href="' + escapeHtml(item.sourceUrl) + '">' + escapeHtml(item.sourceName) + '</a>';
  const prompt = '<a href="' + promptPath + '">' + (zh ? '原词' : 'Prompt') + '</a>';
  const play = '<a href="' + escapeHtml(item.video) + '">' + (zh ? '视频' : 'Video') + '</a>';
  return [
    '<td width="33%" valign="top">',
    '<a href="' + promptPath + '"><img src="./assets/previews/' + item.slug + '.webp" alt="' + title + '" width="100%" /></a><br>',
    '<a href="' + promptPath + '"><strong>' + title + '</strong></a><br>',
    author + ' · ' + prompt + ' · ' + play + '<br>',
    '<sub>' + escapeHtml(item.categoryLabel[language]) + ' · ' + escapeHtml(item.duration) + ' · <a href="' + page + '">' + (zh ? '官网画廊' : 'Web Gallery') + '</a></sub>',
    '</td>',
  ].join('\n');
}

function grid(items, language) {
  const rows = [];
  for (let index = 0; index < items.length; index += 3) {
    const cells = items.slice(index, index + 3).map((item) => tile(item, language));
    while (cells.length < 3) cells.push('<td width="33%" valign="top"></td>');
    rows.push('<tr>\n' + cells.join('\n') + '\n</tr>');
  }
  return '<table>\n' + rows.join('\n') + '\n</table>';
}

function promptPage(item) {
  const longest = Math.max(0, ...(item.prompt.match(/~+/g) ?? []).map((run) => run.length));
  const fence = '~'.repeat(Math.max(4, longest + 1));
  return [
    '# ' + item.title.en,
    '[Watch on BeatAPI](' + detail(item, 'en') + ') · [Play video](' + item.video + ') · [JSON](./' + item.slug + '.json)',
    '[![' + item.title.en + '](../assets/previews/' + item.slug + '.webp)](' + item.video + ')',
    '[' + item.sourceName + '](' + item.sourceUrl + ') · ' + item.categoryLabel.en + ' · ' + item.duration + ' · ' + item.aspectRatio,
    '## Original prompt',
    fence + 'text\n' + item.prompt + '\n' + fence,
    '[Prompt source](' + item.promptSourceUrl + ') · [All prompts](./README.md)',
  ].join('\n\n') + '\n';
}

function readme(catalog, sections, language) {
  const zh = language === 'zh';
  const count = catalog.length;
  const browse = gallery(language);
  const api = apiPage(language);
  const pricing = site + '/pricing' + tracking;
  const docs = 'https://beatapi.io/docs/quick-guide' + tracking;
  const generator = site + (zh ? '/zh' : '') + '/generator?model=magi-2&utm_source=github&utm_medium=referral&utm_campaign=awesome-magi-2-prompts';
  const how = zh ? '如何使用原词' : 'How to use a prompt';
  const credits = zh ? '作者与来源' : 'Credits';

  const preview = zh ? '[MAGI-2.5 API 预告](https://beatapi.io/magi-2-5-api) · [作者演示与观察要点](https://github.com/BeatAPI/awesome-magi-2-5-prompts)' : '[MAGI-2.5 API preview](https://beatapi.io/magi-2-5-api) · [Creator examples and viewing notes](https://github.com/BeatAPI/awesome-magi-2-5-prompts)';
  const topCtaBar = [
    '**[' + (zh ? '在线提示词画廊' : 'Live Prompt Gallery') + '](' + browse + ')**',
    '**[' + (zh ? '使用 MAGI-2 API' : 'Use MAGI-2 API') + '](' + api + ')**',
    '**[' + (zh ? '价格方案' : 'Pricing') + '](' + pricing + ')**',
    '**[' + (zh ? 'API 文档' : 'API Docs') + '](' + docs + ')**',
    '**[' + (zh ? 'English' : '简体中文') + '](' + (zh ? './README.md' : './README.zh-CN.md') + ')**',
    '**[' + (zh ? '全部 ' + count + ' 条原词' : 'All ' + count + ' Prompts') + '](./prompts/README.md)**',
  ].join(' · ');

  const categoryNav = [
    ...sections.map(({ group, items }) => '[' + group[language] + ' (' + items.length + ')](#' + group.id + ')'),
    '[' + (zh ? '完整 JSON' : 'Full JSON') + '](./data/videos.json)',
    '[' + (zh ? '提交案例' : 'Submit a Case') + '](' + issue + ')',
  ].join(' · ');

  return [
    '<p align="center"><a href="' + browse + '"><img src="./assets/readme-hero.webp" alt="Awesome MAGI-2 Prompts — BeatAPI Video Prompt Gallery" width="100%" /></a></p>',
    zh ? '# Awesome MAGI-2 视频提示词库' : '# Awesome MAGI-2 Prompts',
    zh
      ? '浏览 ' + count + ' 条 Sand.ai **MAGI-2** 实片与作者公开完整提示词，研究对白、环境音效、分镜节奏与参考素材，由 [BeatAPI](https://beatapi.io/zh' + tracking + ') 整理托管。'
      : 'Watch ' + count + ' playable videos made with Sand.ai’s **MAGI-2** alongside the full original prompts their creators shared — studying dialogue, ambient sound, cut timing, and visual references, curated by [BeatAPI](https://beatapi.io' + tracking + ').',
    topCtaBar,
    preview,
    categoryNav,
    ...sections.flatMap(({ group, items }) => [
      '<a id="' + group.id + '"></a>',
      '## ' + group[language] + ' (' + items.length + ')',
      grid(items, language),
    ]),
    '## ' + how,
    zh
      ? '1. 点击卡片预览图或「原词」在 GitHub 阅读和复制完整提示词，点击「视频」直接播放成片，或点击「官网画廊」在 BeatAPI 交互筛选。\n2. 在 [MAGI-2 Generator](' + generator + ') 或 [MAGI-2 API](' + api + ') 中准备输入；单次请求最多 5,000 字符，长原词可分镜拆段测试。\n3. 若原词引用图片、视频或音频，请打开作者原帖核对素材并上传对应参考。\n\n[![' + 'BeatAPI 官网素材库实拍：分类、搜索与视频预览](./assets/gallery-preview.jpg)](' + browse + ')'
      : '1. Select a preview or **Prompt** to inspect and copy the verbatim prompt on GitHub, **Video** to watch the clip directly, or **Web Gallery** to filter interactively on BeatAPI.\n2. Run your own prompt in [MAGI-2 Generator](' + generator + ') or via the [MAGI-2 API](' + api + ') (up to 5,000 characters per request).\n3. If a creator references external images, video, or audio, check the linked source post and supply your own references.\n\n[![The live BeatAPI gallery with category filters, search and video previews](./assets/gallery-preview.jpg)](' + browse + ')',
    '## ' + (zh ? '更多 BeatAPI 开源提示词画廊' : 'More BeatAPI Galleries'),
    [
      '- [Awesome HappyWan Prompts](https://github.com/BeatAPI/awesome-happywan-prompts) — 200+ HappyWan / Black Falcon video prompts ([Live gallery](https://beatapi.io/happywan-prompts' + tracking + '))',
      '- [Awesome Midjourney V9 Prompts](https://github.com/BeatAPI/awesome-midjourney-v9-prompts) — Midjourney V9 prompts & `--thinking` / `--sref` studies ([Live gallery](https://beatapi.io/midjourney-v9-prompts' + tracking + '))',
      '- [Awesome FLUX 3.1 Prompts](https://github.com/BeatAPI/awesome-flux-3-1-prompts) — FLUX 3.1 Image prompts & editing cases ([Live gallery](https://beatapi.io/flux-3-1-prompts' + tracking + '))',
      '- [BeatAPI Live Gallery](https://beatapi.io' + (zh ? '/zh' : '') + '/gallery' + tracking + ') · [Full JSON Catalog](./data/videos.json) · [Submit a Case](' + issue + ')',
    ].join('\n'),
    '## ' + credits,
    zh
      ? '每张卡片均链接至作者原帖，原词文件分别注明成片来源和提示词出处。授权说明见 [LICENSE.md](./LICENSE.md)。'
      : 'Each card links directly to its creator’s post. Each prompt file credits the video post and prompt source separately. See [LICENSE.md](./LICENSE.md).',
    preview,
  ].join('\n\n') + '\n';
}

export async function buildGalleryReadmes(root, catalog) {
  const sections = groups
    .map((group) => ({ group, items: catalog.filter((item) => group.categories.includes(item.category)) }))
    .filter(({ items }) => items.length);
  const listed = sections.flatMap(({ items }) => items.map((item) => item.slug)).sort();
  assert.deepEqual(listed, catalog.map((item) => item.slug).sort(), 'Each case must appear in exactly one README category');
  await mkdir(path.join(root, 'data'), { recursive: true });
  await copyFile(path.join(root, 'prompts/catalog.json'), path.join(root, 'data/videos.json'));
  for (const item of catalog) {
    await writeFile(path.join(root, 'prompts', item.slug + '.md'), promptPage(item));
  }
  for (const language of ['en', 'zh']) {
    const file = language === 'en' ? 'README.md' : 'README.zh-CN.md';
    await writeFile(path.join(root, file), readme(catalog, sections, language));
  }
}
