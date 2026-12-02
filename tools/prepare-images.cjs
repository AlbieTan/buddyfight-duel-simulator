const fs=require('node:fs'),crypto=require('node:crypto');
const files={drum:'BT01-0021EN.png',jack:'TD03-0004EN.png',storm:'TD03-0001EN.png',jamadhar:'TD01-0002EN.png',extreme:'TD01-0004EN.png',rapier:'TD01-0005EN.png',dagger:'TD01-0007EN.png',bronze:'TD03-0010EN.png',green:'TD01-0012EN.png',blue:'BT01-0024EN.png',charge:'TD03-0014EN.png',heal:'IS01-0008EN.png',grimoire:'TD01-0009EN.png',sword:'TD01-0014EN.png',impact:'TD01-0015EN.png'};
const urls=Object.fromEntries(Object.entries(files).map(([id,file])=>{const hash=crypto.createHash('md5').update(file).digest('hex');return [id,`https://static.wikia.nocookie.net/buddyfight/images/${hash[0]}/${hash.slice(0,2)}/${file}/revision/latest`];}));
fs.writeFileSync('dist/images.js','window.CARD_IMAGES='+JSON.stringify(urls,null,2)+';\n');
fs.writeFileSync('artwork-sources.json',JSON.stringify(Object.fromEntries(Object.entries(urls).map(([id,url])=>[id,{url,source:'Future Card Buddyfight Wiki / Fandom',rights:'Original card artwork © Bushiroad and credited illustrators. Unofficial fan recreation.'}])),null,2));
console.log('Prepared original Wiki CDN references for '+Object.keys(urls).length+' cards.');
