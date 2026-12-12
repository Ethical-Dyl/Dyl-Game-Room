'use strict';
const fs = require('node:fs'), path = require('node:path'), esbuild = require('esbuild');
const {games} = require('./session.cjs'), Party = require('../lib/party');
const assets = path.join(__dirname,'../public'), out = path.join(__dirname,'dist');

function clientFile(name) {
  const file = path.join(assets,name);
  if (!/^(?:[\w-]+\/)*[\w.-]+$/.test(name) || !fs.lstatSync(file).isFile() || fs.realpathSync(file)!==file)
    throw new Error('Expected an unlinked public file: '+name);
  return file;
}

async function build() {
  fs.rmSync(out,{recursive:true,force:true});
  fs.mkdirSync(out,{recursive:true});
  // Only explicitly reviewed files go online, including inside art and vendor.
  for (const name of fs.readFileSync(path.join(__dirname,'assets.txt'),'utf8').trim().split(/\s+/)) {
    const source = clientFile(name), target = path.join(out,name);
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.copyFileSync(source,target);
  }
  fs.writeFileSync(path.join(out,'_redirects'),'/ /try 302\n');
  fs.copyFileSync(path.join(__dirname,'_headers'),path.join(out,'_headers'));
  const decks = Object.fromEntries([...games.keys()].filter(Party.has).map(slug=>{
    const cards = Party.deal(slug,true).sort((a,b) => a.question.localeCompare(b.question,'en'));
    return [slug,cards];
  }));
  await esbuild.build({
    entryPoints:[path.join(__dirname,'browser.js')], outfile:path.join(out,'demo.js'),
    bundle:true, platform:'browser', format:'iife', globalName:'GameDemo', minify:true, charset:'utf8',
    alias:{'node:crypto':path.join(__dirname,'random.js')},
    plugins:[{name:'practice-cards',setup(build){
      build.onLoad({filter:/party-decks\.js$/},()=>({contents:'module.exports = '+JSON.stringify(decks)}));
    }}]
  });
  const html = page => fs.readFileSync(clientFile(page+'.html'),'utf8')
    .replace('<script defer', '<script defer src="/demo.js"></script><script defer')
    .replace(/(?:src|href)="\/([\w.-]+\.(?:js|css))"/g,(attribute,name)=>{
      const hash = require('node:crypto').hash('sha384',fs.readFileSync(path.join(out,name)),'base64');
      return attribute+' integrity="sha384-'+hash+'"';
    });
  fs.writeFileSync(path.join(out,'try.html'),html('spooky'));
  for (const [slug,{page}] of games) {
    const base = path.join(out,'try',slug);
    fs.mkdirSync(base,{recursive:true});
    const body = html(page);
    fs.writeFileSync(base+'.html',body);
    fs.writeFileSync(path.join(base,'tv.html'),body);
  }
  console.log('Built',games.size,'practice games and TV displays.');
}
build().catch(error=>{console.error(error);process.exitCode=1;});
