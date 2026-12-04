#!/usr/bin/env node
// Builds dist/: ONE self-contained index.html (CSS+JS inlined) + flat support files.
// Use dist/ when folder structure is awkward (e.g. uploading files by hand to GitHub): upload its files flat.
const fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, '..', 'src'), OUT = path.join(__dirname, '..', 'dist'), rd = f => fs.readFileSync(path.join(SRC, f), 'utf8');
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
let html = rd('index.html');
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/, (m, f) => '<style>' + rd(f) + '</style>');
html = html.replace(/<script src="([^"]+)"><\/script>\n?/g, (m, f) => { const js = rd(f); if (/<\/script/i.test(js)) throw new Error(f + ' contains </script'); return '<script>\n' + js + '\n</script>\n'; });
html = html.replace(/icons\//g, '');
fs.writeFileSync(path.join(OUT, 'index.html'), html);
fs.writeFileSync(path.join(OUT, 'manifest.json'), rd('manifest.json').replace(/icons\//g, ''));
fs.writeFileSync(path.join(OUT, 'sw.js'), rd('sw.js').replace(/FILES=\[[^\]]*\]/, 'FILES=["./","index.html","manifest.json","icon.svg","icon-192.png","icon-512.png"]'));
fs.writeFileSync(path.join(OUT, 'version.json'), rd('version.json'));
for (const f of fs.readdirSync(path.join(SRC, 'icons'))) fs.copyFileSync(path.join(SRC, 'icons', f), path.join(OUT, f));
fs.writeFileSync(path.join(OUT, 'README.txt'), 'فایل‌های این پوشه را همگی (بدون پوشه اضافه) در ریشه مخزن GitHub آپلود کنید؛ سپس Settings > Pages > Deploy from a branch > main / (root).\nUpload ALL files of this folder flat to the repository root, then enable GitHub Pages (branch main, folder / (root)).\n');
console.log('dist built: ' + fs.readdirSync(OUT).join(', '));
