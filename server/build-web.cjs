const {cpSync, copyFileSync, mkdirSync, rmSync} = require('node:fs');
const {basename, extname, join, resolve} = require('node:path');

const project = resolve(__dirname, '..');
const web = join(project, 'web');
const output = join(project, '.vercel-static');

rmSync(output, {recursive: true, force: true});
cpSync(web, output, {
 recursive: true,
 filter: source => !basename(source).startsWith('.') && extname(source) !== '.pxo',
});

const publicData = join(output, 'data');
mkdirSync(publicData, {recursive: true});
for (const name of ['items.json', 'dialogues.json']) {
 copyFileSync(join(project, 'data', name), join(publicData, name));
}
