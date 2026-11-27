import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { buildGalleryReadmes } from './gallery-readmes.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const catalog = JSON.parse(await readFile(path.join(root, 'prompts/catalog.json'), 'utf8'));
const all = path.join(root, 'prompts');
const pageSize = 25;
const categories = Map.groupBy(catalog, item => item.category);
for (const field of ['publicId', 'slug', 'prompt', 'video', 'thumbnail', 'sourceUrl']) {
  assert.equal(new Set(catalog.map(item => item[field])).size, catalog.length, 'Duplicate ' + field);
}
for (const item of catalog) {
  assert.deepEqual(JSON.parse(await readFile(path.join(all, item.slug + '.json'), 'utf8')), item);
  assert.match(item.video, /^https:\/\/cdn\.beatapi\.io\/prompt-gallery\/magi-2\/.+\.webm$/);
}
function card(item, prefix, language) {
  const zh = language === 'zh';
  return [
    '### ' + item.title[language],
    '[![' + item.title[language] + '](' + prefix + 'assets/previews/' + item.slug + '.webp)](' + item.video + ')',
    '[' + (zh ? '播放视频' : 'Play video') + '](' + item.video + ') · [' + item.sourceName + '](' + item.sourceUrl + ') · ' + item.duration + ' · ' + item.aspectRatio,
    '<details>\n<summary>' + (zh ? '查看完整提示词' : 'Read the full prompt') + '</summary>\n\n~~~~text\n' + item.prompt.split('\n').map(line => line.trimEnd()).join('\n') + '\n~~~~\n\n</details>',
    '[' + (zh ? '提示词出处' : 'Prompt source') + '](' + item.promptSourceUrl + ') · [JSON](' + prefix + 'prompts/' + item.slug + '.json)',
  ].join('\n\n');
}
await mkdir(path.join(all,'pages'),{recursive:true});
await mkdir(path.join(all,'use-cases'),{recursive:true});
const pages = Math.ceil(catalog.length / pageSize);
const index = Array.from({length:pages}, (_,i) => '[' + (i*pageSize+1) + '–' + Math.min((i+1)*pageSize,catalog.length) + '](./pages/' + (i+1) + '.md)').join(' · ');
const groups = [...categories].map(([key,items])=>'[' + items[0].categoryLabel.en + ' (' + items.length + ')](./use-cases/' + key + '.md)').join(' · ');
await writeFile(path.join(all,'README.md'), '# All ' + catalog.length + ' MAGI-2 prompts\n\n' + index + '\n\n' + groups + '\n\n' + catalog.map((x,i)=>(i+1)+'. ['+x.title.en+'](./'+x.slug+'.md) · [Video]('+x.video+')').join('\n') + '\n');
for (let i=0;i<pages;i++) {
  await writeFile(path.join(all,'pages', (i+1)+'.md'), '# MAGI-2 prompts · '+(i*pageSize+1)+'–'+Math.min((i+1)*pageSize,catalog.length)+'\n\n[All cases](../README.md)\n\n'+catalog.slice(i*pageSize,(i+1)*pageSize).map(x=>card(x,'../../','en')).join('\n\n')+'\n');
}
for (const [key,items] of categories) {
  await writeFile(path.join(all,'use-cases',key+'.md'),'# '+items[0].categoryLabel.en+'\n\n[All cases](../README.md)\n\n'+items.map(x=>card(x,'../../','en')).join('\n\n')+'\n');
}
await buildGalleryReadmes(root, catalog);
