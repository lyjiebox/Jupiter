// Inline this project's local files so a single HTML can be played offline.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const url = file => {
  const type = file.endsWith('.png') ? 'image/png' : 'font/woff2';
  return 'data:' + type + ';base64,' + fs.readFileSync(path.join(root, file)).toString('base64');
};

const out = path.resolve(process.argv[2] || 'dist/BattleBots.html');
if (out === path.join(root, 'index.html')) throw Error('请选择独立的输出路径');
const html = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>\n' + read('style.css') + '</style>')
  .replace(/<script src="(js\/\w+\.js)"><\/script>/g, (_, file) => '<script>\n' + read(file) + '</script>')
  .replace(/assets\/[\w-]+\.(png|woff2)/g, url)
  .replace('</body>', () => '<!--\n' + read('assets/Fusion-Pixel-LICENSE.txt') + '\n-->\n</body>');
fs.mkdirSync(path.dirname(out), {recursive:true});
fs.writeFileSync(out, html);
console.log(out);
