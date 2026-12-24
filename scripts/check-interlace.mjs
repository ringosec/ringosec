// ringosec's UI comes from the Interlace registry (ds.interlace.tools), never hand-rolled.
// Every file under components/ui and lib must carry the registry's "// @interlace/<name> vX" banner,
// except the files listed here, which are ringosec's own brand pieces.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const OWN = new Set(['lib/utils.ts']); // ponytail: shadcn's alias for @interlace/cn; banner is in the file
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const banner = /^\/\/ @interlace\/[a-z0-9-]+ v\d/m;
// topbar-row-item.ts ships inside the topbar-nav item, without its own banner.
const bundled = new Set(['components/ui/patterns/topbar-row-item.ts']);
const bad = [...walk('components/ui'), ...walk('lib')].filter((f) => /\.(tsx?|css)$/.test(f) && !OWN.has(f) && !bundled.has(f) && !banner.test(readFileSync(f, 'utf8')));
if (bad.length) {
  console.error(`Not from Interlace:\n  ${bad.join('\n  ')}\nInstall the component with \`npx shadcn add @interlace/<name>\`, or add it to Interlace first.`);
  process.exit(1);
}
console.log('components/ui and lib: all from Interlace');
