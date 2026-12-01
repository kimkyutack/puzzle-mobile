import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../apps/admin/public/_studio/',import.meta.url));
const dictionary=JSON.parse(await fs.readFile(new URL('../config/studio-translations.json',import.meta.url),'utf8'));
const languages=['ko','en','ja'];
const labels={ko:'한국어',en:'English',ja:'日本語'};
const escape=value=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const decode=value=>value.replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>');
const pageUrl=(locale,page)=>`${locale==='ko'?'':'/'+locale}${page}`;

/** Build-time translation of trusted, checked-in HTML; no browser translation service. */
export function localizeStudioHtml(original,locale,page){
 const translate=value=>{
  if(locale==='ko')return value;
  const key=decode(value.trim());
  if(!/[가-힣]/.test(key))return value;
  const translated=dictionary[key]?.[locale==='en'?0:1];
  if(!translated)throw Error(`Missing ${locale} translation in ${page}: ${key}`);
  return value.replace(value.trim(),escape(translated));
 };
 let html=original.replace(/<!-- studio-locales:start -->[\s\S]*?<!-- studio-locales:end -->\s*/g,'');
 html=html.split(/(<[^>]+>)/g).map(token=>token.startsWith('<')
  ?token.replace(/\b(alt|aria-label|title|data-video|data-title|content)="([^"]*)"/g,(_,name,value)=>`${name}="${translate(value)}"`)
  :translate(token)).join('');
 html=html.replace('<html lang="ko">',`<html lang="${locale}">`)
  .replace('content="ko_KR"',`content="${{ko:'ko_KR',en:'en_US',ja:'ja_JP'}[locale]}"`);
 if(locale!=='ko'){
  html=html.replace(/href="(\/(?:#[^"]*|(?:gallery|games|stories)\/[^"]*)?)"/g,(_,href)=>`href="/${locale}${href}"`);
 }
 // Policy bodies already have maintained translations on this domain.
 html=html.replace(/https:\/\/(?:puzzle-mobile\.ddr1323\.workers\.dev|hiddenstage\.app)\/official(?:\/(?:ko|en|ja))?\/(privacy|terms|account-deletion)/g,(_,policy)=>`https://hiddenstage.app/official${locale==='ko'?'':'/'+locale}/${policy}`);
 html=html.replace(/(rel="canonical" href="|property="og:url" content=")[^"]+/g,(_,prefix)=>prefix+'https://hiddenstage.app'+pageUrl(locale,page));
 const alternatives=languages.map(lang=>`<link rel="alternate" hreflang="${lang}" href="https://hiddenstage.app${pageUrl(lang,page)}">`).join('\n');
 html=html.replace('</head>',`<!-- studio-locales:start -->\n${alternatives}\n<link rel="alternate" hreflang="x-default" href="https://hiddenstage.app${page}">\n<!-- studio-locales:end -->\n</head>`);
 const menuLabel={ko:'언어 선택',en:'Choose language',ja:'言語を選択'}[locale];
 const menu=`<!-- studio-locales:start --><details class="studio-language"><summary aria-label="${menuLabel}">${labels[locale]} <span aria-hidden="true">⌄</span></summary><nav aria-label="${menuLabel}">${languages.map(lang=>`<a data-site-language="${lang}" lang="${lang}" hreflang="${lang}" href="${pageUrl(lang,page)}"${lang===locale?' aria-current="page"':''}>${labels[lang]}</a>`).join('')}</nav></details><!-- studio-locales:end -->\n`;
 html=html.replace(/(<header class="site-header wrap">[\s\S]*?)(<\/header>)/,(_,header,end)=>header+menu+end);
 return html;
}

async function sources(directory=''){
 const result=[];
 for(const entry of await fs.readdir(path.join(root,directory),{withFileTypes:true})){
  if(entry.isDirectory()&&!['en','ja','media'].includes(entry.name))result.push(...await sources(path.join(directory,entry.name)));
  else if(entry.isFile()&&entry.name==='index.html')result.push(path.join(directory,entry.name));
 }
 return result;
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 let count=0;
 for(const file of await sources()){
  const original=await fs.readFile(path.join(root,file),'utf8');
  const page='/'+file.replace(/index\.html$/,'').split(path.sep).join('/');
  for(const locale of languages){
   const destination=path.join(root,locale==='ko'?'':locale,file);
   await fs.mkdir(path.dirname(destination),{recursive:true});
   await fs.writeFile(destination,localizeStudioHtml(original,locale,page));count++;
  }
 }
 console.log(`Generated ${count} studio pages in Korean, English, and Japanese.`);
}
