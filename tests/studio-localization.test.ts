import {readFile} from 'node:fs/promises';
import {describe,expect,it,vi} from 'vitest';
import {serveStudioSite} from '../apps/api/src/studio-site';

const pages=['/','/games/cloud-garden/','/games/ghostcut/','/games/ruvelt/','/gallery/','/stories/puzzle-to-garden/','/stories/starlit-rabbit/','/stories/ruvelt-battlefield/'];
const localized=(locale:string,page:string)=>(locale==='ko'?'':'/'+locale)+page;
const assets={fetch:async(request:Request)=>{
 const path=new URL(request.url).pathname;
 try{return new Response(request.method==='HEAD'?null:await readFile('apps/admin/public'+path+'index.html'),{headers:{'Content-Type':'text/html; charset=utf-8'}});}
 catch{return new Response(null,{status:404});}
}};

describe('localized unified studio website',()=>{
 it('serves all eight pages in three languages with translated content and same-page language links',async()=>{
  for(const locale of ['ko','en','ja'])for(const page of pages){
   const response=await serveStudioSite(new Request('https://hiddenstage.app'+localized(locale,page)),assets);
   expect(response?.status).toBe(200);
   const html=await response!.text();
   expect(html).toContain(`<html lang="${locale}">`);
   expect(html).toContain(`rel="canonical" href="https://hiddenstage.app${localized(locale,page)}"`);
   for(const language of ['ko','en','ja']){
    expect(html).toContain(`hreflang="${language}" href="${localized(language,page)}"`);
    expect(html).toContain(`hreflang="${language}" href="https://hiddenstage.app${localized(language,page)}"`);
   }
   const withoutLanguageMenu=html.replace(/<!-- studio-locales:start -->[\s\S]*?<!-- studio-locales:end -->/g,'');
   if(locale!=='ko')expect(withoutLanguageMenu).not.toMatch(/[가-힣]/);
   expect(html).toContain('src="/site.js"');
   expect(html).not.toContain('puzzle-mobile.ddr1323.workers.dev');
   expect(html).not.toContain('/en/media/');expect(html).not.toContain('/ja/media/');
  }
 });

 it('keeps localized internal navigation and legal links on the chosen language',async()=>{
  for(const locale of ['en','ja']){
   const html=await (await serveStudioSite(new Request(`https://hiddenstage.app/${locale}/games/cloud-garden/`),assets))!.text();
   expect(html).toContain(`href="/${locale}/#support"`);
   expect(html).toContain(`href="/${locale}/gallery/"`);
   expect(html).toContain(`href="https://hiddenstage.app/official/${locale}/privacy"`);
   expect(html).toContain('mailto:hiddenstagedev@gmail.com');
  }
 });

 it('preserves localized asset redirects, query strings, HEAD and legacy homepage links',async()=>{
  const redirected={fetch:vi.fn(async()=>new Response(null,{status:308,headers:{Location:'https://hiddenstage.app/_studio/en/gallery/?view=all'}}))};
  const redirect=await serveStudioSite(new Request('https://hiddenstage.app/en/gallery?view=all'),redirected);
  expect(redirect?.headers.get('Location')).toBe('/en/gallery/?view=all');
  for(const locale of ['ko','en','ja']){
   const previous=await serveStudioSite(new Request(`https://hiddenstage.app/official/${locale}/`),assets);
   expect(previous?.headers.get('Location')).toBe(localized(locale,'/games/cloud-garden/'));
   const head=await serveStudioSite(new Request('https://hiddenstage.app'+localized(locale,'/'),{method:'HEAD'}),assets);
   expect(head?.status).toBe(200);expect(await head!.text()).toBe('');
  }
 });

 it('does not capture API, admin, policy, media or unsupported-language paths as localized pages',async()=>{
  const fetch=vi.fn(async()=>new Response(null,{status:404}));
  for(const path of ['/api/me','/admin/','/en/api/me','/ja/admin/','/official/en/privacy','/en/media/a.mp4','/fr/games/cloud-garden/']){
   expect(await serveStudioSite(new Request('https://hiddenstage.app'+path),{fetch})).toBeUndefined();
  }
  expect(fetch).not.toHaveBeenCalled();
  expect(await serveStudioSite(new Request('https://hiddenstage.app/en/',{method:'POST'}),{fetch})).toBeUndefined();
 });
});
