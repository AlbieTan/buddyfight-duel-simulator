import { writeFile, mkdir } from 'node:fs/promises';
const url = process.argv[2] || 'https://buddyfight.fandom.com/wiki/Drum_Bunker_Dragon';
const r = await fetch(url);
const html = await r.text();
console.log(r.status);
console.log([...html.matchAll(/(?:src|href|content)=["'](https:[^"']+\.(?:jpg|png|webp)[^"']*)["']/g)].map(x=>x[1]).filter(x=>/drum|bunker|card|large|wikia/i.test(x)).slice(0,15).join('\n'));
