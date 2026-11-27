import assert from 'node:assert/strict';
import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const groups = [
  { en: 'Action and fantasy', zh: '动作与奇幻', categories: ['action', 'fantasy', 'horror'] },
  { en: 'Animation and games', zh: '动画与游戏', categories: ['animation', 'anime', 'gameplay'] },
  { en: 'Short films and dialogue', zh: '短片与对白', categories: ['short-films', 'dialogue', 'vlog'] },
  { en: 'Comedy', zh: '喜剧', categories: ['comedy'] },
  { en: 'Commercials, fashion and music', zh: '广告、时尚与音乐', categories: ['advertising', 'fashion', 'music-video', 'dance'] },
];

const site = 'https://beatapi.io';
const issue = 'https://github.com/BeatAPI/awesome-magi-2-prompts/issues/new?template=submit-a-case.yml';

function gallery(language) {
  return site + (language === 'zh' ? '/zh' : '') + '/magi-2-prompts';
}

function detail(item, language) {
  return site + (language === 'zh' ? '/zh' : '') + '/prompts/magi-2/' + item.slug + '-' + item.publicId;
}

function escapeHtml(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function tile(item, language) {
  const zh = language === 'zh';
  const title = escapeHtml(item.title[language]);
  const page = detail(item, language);
  const author = '<a href="' + escapeHtml(item.sourceUrl) + '">' + escapeHtml(item.sourceName) + '</a>';
  const prompt = '<a href="./prompts/' + item.slug + '.md">' + (zh ? '完整原词' : 'Full prompt') + '</a>';
  const play = '<a href="' + escapeHtml(item.video) + '">' + (zh ? '播放' : 'Video') + '</a>';
  return [
    '<td width="33%" valign="top">',
    '<a href="' + page + '"><img src="./assets/previews/' + item.slug + '.webp" alt="' + title + '" width="100%"></a><br>',
    '<a href="' + page + '"><strong>' + title + '</strong></a><br>',
    author + ' · ' + prompt + ' · ' + play + '<br>',
    '<sub>' + escapeHtml(item.categoryLabel[language]) + ' · ' + escapeHtml(item.duration) + '</sub></td>',
  ].join('\n');
}

function grid(items, language) {
  const rows = [];
  for (let index = 0; index < items.length; index += 3) {
    rows.push('<tr>\n' + items.slice(index, index + 3).map((item) => tile(item, language)).join('\n') + '\n</tr>');
  }
  return '<table>\n' + rows.join('\n') + '\n</table>';
}

function headingAnchor(text) {
  return text.toLowerCase().replace(/[,，、]/g, '').replaceAll(' ', '-');
}

// X status IDs encode publication time. Other sources can supply publishedAt.
function sourceDate(item) {
  if (item.publishedAt) return Date.parse(item.publishedAt);
  const statusId = new URL(item.sourceUrl).pathname.match(/\/status\/(\d+)\/?$/)?.[1];
  return statusId ? Number((BigInt(statusId) >> 22n) + 1288834974657n) : NaN;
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
  const recentTitle = zh ? '近期作者作品' : 'Recent creator posts';
  const how = zh ? '如何使用原词' : 'How to use a prompt';
  const credits = zh ? '作者与来源' : 'Credits';
  const contents = sections.map(({ group, items }) => '- [' + group[language] + '](#' + headingAnchor(group[language]) + ') (' + items.length + ')');
  contents.push(...[recentTitle, how, credits].map((title) => '- [' + title + '](#' + headingAnchor(title) + ')'));
  const recent = catalog.map((item) => ({ item, at: sourceDate(item) })).filter(({ at }) => Number.isFinite(at))
    .sort((a, b) => b.at - a.at).slice(0, 8);
  return [
    zh ? '# MAGI-2 视频提示词库' : '# Awesome MAGI-2 Prompts',
    '[![MAGI-2 Video Prompt Gallery](./assets/readme-hero.webp)](' + browse + ')',
    zh ? '[English](./README.md) · 简体中文' : 'English · [简体中文](./README.zh-CN.md)',
    zh ? '看 ' + count + ' 条 Sand.ai MAGI-2 成片，对照作者的完整提示词，研究对白、音效、分镜节奏和参考素材。'
       : 'Watch ' + count + ' videos made with Sand.ai’s MAGI-2 and read the full prompts their creators shared. Explore how dialogue, ambient sound, cut timing and visual references shape each clip.',
    '**[' + (zh ? '▶ 在 BeatAPI 浏览全部 ' + count + ' 条视频' : '▶ Watch all ' + count + ' videos on BeatAPI') + '](' + browse + ')**',
    '[![' + (zh ? 'BeatAPI 官网素材库实拍：分类、搜索与视频预览' : 'The live BeatAPI gallery with category filters, search and video previews') + '](./assets/gallery-preview.jpg)](' + browse + ')',
    zh ? '[逐条阅读原词](./prompts/README.md) · [MAGI-2 API](https://beatapi.io/zh/magi-2-api) · [下载完整 JSON](./data/videos.json) · [提交案例](' + issue + ')' : '[Prompt files](./prompts/README.md) · [MAGI-2 API](https://beatapi.io/magi-2-api) · [Full JSON catalog](./data/videos.json) · [Submit a case](' + issue + ')',
    '## ' + (zh ? '目录' : 'Contents'),
    contents.join('\n'),
    ...sections.flatMap(({ group, items }) => ['## ' + group[language], grid(items, language)]),
    '## ' + recentTitle,
    recent.map(({ item, at }) => '- ' + new Date(at).toISOString().slice(0, 10) + ' · [' + item.title[language] + '](./prompts/' + item.slug + '.md) · [' + item.sourceName + '](' + item.sourceUrl + ')').join('\n'),
    '## ' + how,
    zh ? '1. 点预览图到官网看成片，或点「完整原词」在 GitHub 阅读和复制全文。\n2. 在 [MAGI-2 Generator](https://beatapi.io/zh/generator?model=magi-2) 中准备自己的输入。单次请求最多 5,000 个字符；长原词可以分镜研读，自行选择这次要用的段落。\n3. 如果原词引用图片、视频或音频，请打开作者原帖核对素材，并在 Generator 中自行上传。'
       : '1. Select a preview to watch the clip on BeatAPI, or choose **Full prompt** to read and copy the original on GitHub.\n2. Prepare your input in the [MAGI-2 Generator](https://beatapi.io/generator?model=magi-2). Each request accepts up to 5,000 characters. For a longer prompt, choose the passage you want to try.\n3. If the creator refers to images, video or audio, check the source post and upload the corresponding references in Generator.',
    '## ' + credits,
    zh ? '每张卡片都链接到作者原帖。原词文件分别注明成片来源和提示词出处。授权说明见 [LICENSE](./LICENSE.md)。' : 'Each card links to its creator’s post. Each prompt file credits the video post and the prompt source separately. See the [license and attribution notes](./LICENSE.md).',
  ].join('\n\n') + '\n';
}

export async function buildGalleryReadmes(root, catalog) {
  const sections = groups.map((group) => ({ group, items: catalog.filter((item) => group.categories.includes(item.category)) }))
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
