// Сборка: исходники -> один index.html, который работает и без сервера, и без сети.
// node tools/build.mjs [--test out.html]
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';import {build,transform} from 'esbuild';import {deflateSync} from 'fflate';
const R=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),rd=f=>fs.readFileSync(path.join(R,f),'utf8'),ti=process.argv.indexOf('--test'),out=ti>0?process.argv[ti+1]:path.join(R,'index.html');
const sim=n=>'src/sim/'+n+'.js',ui=n=>'src/ui/'+n+'.js',vw=n=>'src/view/'+n+'.js';
const ORDER=[sim('core'),ui('icons0'),...['map','fauna','weather','audio','state','nav','village','achievements','research','heroes','wolves','autopilot','cycle','ai','saga','colossus','banner','bell','quake','fate','legacy','turtle','code','darkmaps','dark','wonder','nature','camps','legion','cine','caravan'].map(sim),...['gl','terrain','camera','fx','scene','flag','wonder','quake','legacy','turtle','dark','colossus','render'].map(vw),...['glue','panels','menu','hud','input','touch','fort','saga','saves','dark','admin','sound'].map(ui),'src/main.js'];
let src='';for(const f of ORDER)src+=f===ui('icons0')?rd(ui('icons')).replace(/function achIconHtml/,'function achIconHtml'):rd(f),src+='\n';
const js='import {inflateSync,deflateSync} from "fflate";\n(function(){"use strict";\n'+src+'\n})();';
const b=await build({stdin:{contents:js,resolveDir:R,loader:'js'},bundle:true,write:false,format:'iife',target:['es2020','safari15'],minify:ti<0,sourcemap:ti>0?'inline':false,define:{MODEL_DATA:'__MD__',SFX_DATA:'__SD__',__TEST__:ti>0?'true':'false'},legalComments:'none',logLevel:'warning'});
const model=Buffer.from(deflateSync(fs.readFileSync(path.join(R,'assets/models.bin')),{level:9})).toString('base64');
const sfx={};for(const f of fs.readdirSync(path.join(R,'assets/sfx')).sort())sfx[f.slice(0,-4)]=fs.readFileSync(path.join(R,'assets/sfx',f)).toString('base64');
const font=(n,w,f,u)=>'@font-face{font-family:'+n+';font-weight:'+w+';font-display:swap;src:url(data:font/woff2;base64,'+fs.readFileSync(path.join(R,'node_modules',f)).toString('base64')+') format("woff2");unicode-range:'+u+'}';
const CY='U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116',LA='U+0000-00FF,U+2000-206F,U+20AC,U+2190-2193,U+2212';
const css=font('Philosopher',700,'@fontsource/philosopher/files/philosopher-cyrillic-700-normal.woff2',CY)+font('Philosopher',700,'@fontsource/philosopher/files/philosopher-latin-700-normal.woff2',LA)+font('Manrope','200 800','@fontsource-variable/manrope/files/manrope-cyrillic-wght-normal.woff2',CY)+font('Manrope','200 800','@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2',LA)+(await transform(rd('src/style.css')+rd('src/fort.css'),{loader:'css',minify:true})).code.replace(/url\("?ui\/([\w-]+\.webp)"?\)/g,(_,f)=>'url(data:image/webp;base64,'+fs.readFileSync(path.join(R,'assets/ui',f)).toString('base64')+')');
let html=rd('src/index.html').replace('/*CSS*/',()=>css).replace('/*JS*/',()=>('var __MD__="'+model+'",__SD__='+JSON.stringify(sfx)+';\n'+b.outputFiles[0].text).replace(/<\/script/g,'<\\/script'));
fs.writeFileSync(out,html);console.log(out,(html.length/1024|0)+' КБ');
