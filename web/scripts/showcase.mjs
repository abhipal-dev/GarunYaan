// Build only the public pages. No API, portal routes or private environment files.
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';

mkdirSync('.showcase', {recursive:true});
const root = mkdtempSync(resolve('.showcase/build-'));
function write(file, text) {
  const dest = resolve(root,file);
  mkdirSync(dirname(dest), {recursive:true});
  writeFileSync(dest,text);
}
for (const file of ['package.json','postcss.config.mjs','src/lib/preferences.ts',
  ...['layout.tsx','page.tsx','privacy/page.tsx','home.css','marketing.css','globals.css'].map(x=>'src/app/'+x),
  ...['BrandLogo','DesktopTour','FAQ','FleetDemo','HomeSlides','Marketing','Preferences','ProductPreview','PublicSite'].map(x=>'src/components/'+x+'.tsx')]) {
  let text = readFileSync(file,'utf8');
  if (file.endsWith('layout.tsx')) text = text.replaceAll('../../node_modules/', '../../../../node_modules/');
  if (file.endsWith('globals.css')) text = text.replace(/@import '.\/(analytics|dispatch|portal).css';/g,'').replace("@import 'tailwindcss';", "@import 'tailwindcss' source(none);\n@source '../';");
  write(file,text);
}
const ts = JSON.parse(readFileSync('tsconfig.json','utf8'));
ts.compilerOptions.paths['@shared/*'] = ['../../../shared/*'];
ts.include = ['src/**/*.ts','src/**/*.tsx','next-env.d.ts','.next/types/**/*.ts'];
write('tsconfig.json',JSON.stringify(ts));
write('next.config.mjs',"export default {output:'export',trailingSlash:true,devIndicators:false,experimental:{cpus:2}};");
cpSync('public/images',resolve(root,'public/images'),{recursive:true,filter: file =>
  !file.includes('icons') && (!file.includes('.') || /\.(webp|jpg|svg)$|garunyaan-icon.png$/.test(file))});
execFileSync(process.execPath,[resolve('node_modules/next/dist/bin/next'),'build'],{
  cwd:root,stdio:'inherit',env:{...process.env,NEXT_PUBLIC_SHOWCASE:'true',NEXT_TELEMETRY_DISABLED:'1'}
});
write('out/_redirects',['features','how-it-works','solutions','pricing','about','faq','contact','demo','product-tour'].map(id=>'/'+id+' /#'+id+' 302').join('\n'));
console.log('Showcase:',resolve(root,'out'));
