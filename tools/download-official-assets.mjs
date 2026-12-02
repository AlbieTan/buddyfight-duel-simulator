import {writeFile} from 'node:fs/promises';
const assets={
 'official-logo.png':'https://en.fc-buddyfight.com/wordpress/wp-content/themes/fc-buddyfight/img/logo-buddyfight.png',
 'official-cardback.png':'https://en.fc-buddyfight.com/wordpress/wp-content/uploads/buddyfight_cardback.png'
};
for(const [name,url] of Object.entries(assets)){
 try{const r=await fetch(url,{signal:AbortSignal.timeout(12000)});if(!r.ok||!r.headers.get('content-type')?.startsWith('image/'))throw Error('HTTP '+r.status);const data=Buffer.from(await r.arrayBuffer());await writeFile('dist/assets/'+name,data);console.log(name+': saved original '+data.length+' bytes');}
 catch(e){console.log(name+': '+e.message);}
}
