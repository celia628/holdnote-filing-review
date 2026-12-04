import {readFile,writeFile} from 'node:fs/promises';
const dir=new URL('./dist/',import.meta.url);
const files=['review.mjs','archive.mjs','app.mjs'];
const js=(await Promise.all(files.map(f=>readFile(new URL(f,dir),'utf8')))).map(s=>s.replace(/^import [^\n]+;\r?$/gm,'').replace(/^export /gm,'')).join('\n');
const html=await readFile(new URL('index.html',dir),'utf8');
const css=await readFile(new URL('style.css',dir),'utf8');
await writeFile(new URL('./持仓手记-离线体验.html',import.meta.url),html.replace('<link rel="stylesheet" href="./style.css">','<style>'+css+'</style>').replace('<script type="module" src="./app.mjs"></script>',()=>'<script type="module">'+js+'</script>'));
