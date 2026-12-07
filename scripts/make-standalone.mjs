import fs from 'node:fs';
import path from 'node:path';

const dir = 'dist-standalone';
const out = process.argv[2] || '/downloads/atlas-demo-standalone.html';
let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');

const jsFile = html.match(/src="\.\/assets\/([^"]+\.js)"/)[1];
const cssFile = html.match(/href="\.\/assets\/([^"]+\.css)"/)[1];
const js = fs.readFileSync(path.join(dir, 'assets', jsFile), 'utf8');
const css = fs.readFileSync(path.join(dir, 'assets', cssFile), 'utf8');

const assets = {};
const vdir = path.join(dir, 'videos');
if (fs.existsSync(vdir)) {
  for (const f of fs.readdirSync(vdir)) {
    const b64 = fs.readFileSync(path.join(vdir, f)).toString('base64');
    assets['/videos/' + f] = 'data:video/mp4;base64,' + b64;
  }
}
const favicon = fs.readFileSync(path.join(dir, 'favicon.svg')).toString('base64');

html = html.replace(/<link rel="manifest"[^>]*>\s*/g, '');
html = html.replace(/<link rel="apple-touch-icon"[^>]*>\s*/g, '');
html = html.replace(/<link rel="icon"[^>]*>/, '<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,' + favicon + '" />');

const styleTag = '<style>\n' + css + '\n</style>';
html = html.replace(/<link rel="stylesheet"[^>]*>/, () => styleTag);

const inlineScripts =
  '<script>window.__ATLAS_ASSETS__=' + JSON.stringify(assets) + ';</script>\n' +
  '<script type="module">\n' + js + '\n</script>';
html = html.replace(/<script type="module"[^>]*src="[^"]*"[^>]*><\/script>/, () => inlineScripts);

fs.writeFileSync(out, html);
console.log('wrote ' + out + ' (' + (fs.statSync(out).size / 1024).toFixed(0) + ' KB), videos inlined: ' + Object.keys(assets).length);
