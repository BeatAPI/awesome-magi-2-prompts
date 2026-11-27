import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const catalog = JSON.parse(await readFile(path.join(root, 'prompts/catalog.json'), 'utf8'));
const all = path.join(root, 'prompts');
const pageSize = 25;
const featured = 30;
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
await writeFile(path.join(all,'README.md'), '# All ' + catalog.length + ' MAGI-2 prompts\n\n' + index + '\n\n' + groups + '\n\n' + catalog.map((x,i)=>(i+1)+'. ['+x.title.en+'](./'+x.slug+'.json) · [Video]('+x.video+')').join('\n') + '\n');
for (let i=0;i<pages;i++) {
  await writeFile(path.join(all,'pages', (i+1)+'.md'), '# MAGI-2 prompts · '+(i*pageSize+1)+'–'+Math.min((i+1)*pageSize,catalog.length)+'\n\n[All cases](../README.md)\n\n'+catalog.slice(i*pageSize,(i+1)*pageSize).map(x=>card(x,'../../','en')).join('\n\n')+'\n');
}
for (const [key,items] of categories) {
  await writeFile(path.join(all,'use-cases',key+'.md'),'# '+items[0].categoryLabel.en+'\n\n[All cases](../README.md)\n\n'+items.map(x=>card(x,'../../','en')).join('\n\n')+'\n');
}
for (const language of ['en','zh']) {
  const zh=language==='zh';
  const top=zh ? '# MAGI-2 视频提示词库\n\n看成片，展开作者原词，再到原帖查看分镜和参考素材。' : '# Awesome MAGI-2 Prompts\n\nWatch the clip, open the creator’s prompt, and follow the source for storyboards and reference inputs.';
  const menu=zh ? '[English](./README.md) · [查看全部 '+catalog.length+' 组](./prompts/README.md) · [MAGI-2 API](https://beatapi.io/zh/magi-2-api)' : '[简体中文](./README.zh-CN.md) · [Browse all '+catalog.length+' cases](./prompts/README.md) · [MAGI-2 API](https://beatapi.io/magi-2-api)';
  const submit = zh ? '[提交案例](https://github.com/BeatAPI/awesome-magi-2-prompts/issues/new?template=submit-a-case.yml)' : '[Submit a case](https://github.com/BeatAPI/awesome-magi-2-prompts/issues/new?template=submit-a-case.yml)';
  const note=zh ? '案例来自 Sand.ai 的 MAGI-2 正式版。每条保留作者公开的提示词原文。部分作品还需要原作者的参考图、视频或分镜表。' : 'These examples use the flagship MAGI-2 from Sand.ai. Prompts retain the language shared by their creators. Some call for reference images, footage or storyboards in the source thread.';
  const groupsText=[...categories].map(([key,items])=>'['+items[0].categoryLabel[language]+' ('+items.length+')](./prompts/use-cases/'+key+'.md)').join(' · ');
  await writeFile(path.join(root,zh?'README.zh-CN.md':'README.md'),[top,menu+' · '+submit,note,groupsText,'## '+(zh?'精选案例':'Featured examples'),...catalog.slice(0,featured).map(x=>card(x,'./',language)),menu].join('\n\n')+'\n');
}
