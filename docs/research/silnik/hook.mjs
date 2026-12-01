import {registerHooks} from 'node:module';import {existsSync} from 'node:fs';import {pathToFileURL,fileURLToPath} from 'node:url';
const R='D:/forma-new/apps/mobile/src/';
registerHooks({resolve(s,c,n){let p=null;if(s.startsWith('@/'))p=R+s.slice(2);else if(s.startsWith('.')&&c.parentURL?.includes('forma-new'))p=fileURLToPath(new URL(s,c.parentURL));
 if(p){for(const e of['','.ts','/index.ts'])if(existsSync(p+e)&&(e||/\.\w+$/.test(p)))return{url:pathToFileURL(p+e).href,shortCircuit:true,format:'module-typescript'};}return n(s,c);}});
