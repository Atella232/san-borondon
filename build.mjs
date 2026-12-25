// Junta todo en un solo index.html. Uso: node build.mjs <versión> [--base]
import fs from 'node:fs';
const v = process.argv[2] || 'dev', base = process.argv.includes('--base');
const rd = (f) => fs.readFileSync(new URL('src/' + f, import.meta.url), 'utf8');
const wr = (f, s) => fs.writeFileSync(new URL(f, import.meta.url), s);
const stamp = (s) => s.replaceAll('__VERSION__', v);
if (base) wr('index.html', stamp(rd('base.html')));
else {
  const js = ['data.js', 'core.js', 'art.js', 'audio.js', 'ui.js', 'main.js'].map((f) => `// ---- ${f}\n` + rd(f)).join('\n');
  const html = rd('template.html').replace('/*CSS*/', () => rd('style.css')).replace('/*JS*/', () => js.replaceAll('</script', '<\\/script'));
  wr('index.html', stamp(html));
}
wr('sw.js', stamp(rd('sw.js')));
wr('manifest.webmanifest', rd('manifest.webmanifest'));
console.log('ok', v, (fs.statSync(new URL('index.html', import.meta.url)).size / 1024).toFixed(0) + ' KB');
