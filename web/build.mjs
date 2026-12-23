import { build } from 'esbuild';
import fs from 'fs';
import path from 'path';
const here = path.dirname(new URL(import.meta.url).pathname);
const res = await build({ entryPoints: [path.join(here, 'src/main.js')], bundle: true, format: 'iife', minify: true, write: false, target: 'es2020', legalComments: 'none' });
const app = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const tpl = fs.readFileSync(path.join(here, 'index.template.html'), 'utf8');
const out = process.env.OUT_DIR || path.join(here, 'dist');
fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), tpl.replace('__APP__', () => '/* Bellagio twin · Three.js r186 (MIT), three-mesh-bvh (MIT) */\n' + app));
console.log('app', (app.length / 1e3).toFixed(0), 'kB');

// Native terrain pages keep the original source/runtime and ship a self-contained
// derivative through the same build. Local previews need no third-party module CDN.
const root=path.dirname(here);
const worldsOut=process.env.WORLDS_OUT_DIR||path.join(here,'worlds-dist');
for(const id of ['nice','st-george','dubai','salvador']){
  const sourceDir=path.join(root,'worlds',id),html=fs.readFileSync(path.join(sourceDir,'index.html'),'utf8');
  const scripts=[...html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)];
  if(scripts.length!==1)throw new Error('Review terrain module contract: '+id);
  const compiled=await build({stdin:{contents:scripts[0][1],resolveDir:sourceDir,sourcefile:id+'.js',loader:'js'},
    nodePaths:[path.join(here,'node_modules')],bundle:true,format:'iife',minify:true,write:false,target:'es2020',legalComments:'inline'});
  const inline=compiled.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
  const page=html.replace(/<script type="importmap">[\s\S]*?<\/script>/,'').replace(scripts[0][0],()=>'<script>'+inline+'</script>');
  const destination=path.join(worldsOut,'worlds',id);fs.mkdirSync(destination,{recursive:true});
  fs.writeFileSync(path.join(destination,'index.html'),page);
  const geoDir=path.join(sourceDir,'geo');
  if(fs.existsSync(geoDir))fs.cpSync(geoDir,path.join(destination,'geo'),{recursive:true});
  console.log('native terrain',id,(inline.length/1e3).toFixed(0)+'kB');
}
let portal=fs.readFileSync(path.join(root,'portal/index.html'),'utf8');
if(!process.env.WORLDS_OUT_DIR)portal=portal.replaceAll('href="worlds/vegas/"','href="https://joaoccaldas.github.io/bellagio/worlds/vegas/"').replaceAll('href="worlds/kona/"','href="https://joaoccaldas.github.io/bellagio/worlds/kona/"').replaceAll('href="worlds/nice/"','href="worlds/nice/index.html"').replaceAll('href="worlds/st-george/"','href="worlds/st-george/index.html"');
fs.writeFileSync(path.join(worldsOut,'index.html'),portal);
// Reuse the exact Vegas build with a declarative first place for the Luxor card.
const vegasHtml=fs.readFileSync(path.join(out,'index.html'),'utf8');
if(!vegasHtml.includes('<body>'))throw new Error('Review Vegas entry body');
fs.writeFileSync(path.join(out,'luxor.html'),vegasHtml.replace('<body>','<body data-initial-place="Luxor pyramid">'));
