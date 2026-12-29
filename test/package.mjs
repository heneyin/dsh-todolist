/**
 * Release-manifest checks for the published DSH bundle.
 *
 * The browser artifact is shipped as source rather than built, so these checks
 * guard the things npm and the DSH loader depend on: a public package identity,
 * license and repository metadata, a matching loader id, complete exports/files,
 * valid locale metadata, and the icon budget.
 *
 * Run: node test/package.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readText = (relative) => readFileSync(join(root, relative), 'utf8');
const pkg = JSON.parse(readText('package.json'));

assert.equal(pkg.name, 'dsh-plugin-todo-queue', 'package uses the public plugin name');
assert.equal(pkg.private, undefined, 'package is publishable');
assert.equal(pkg.type, 'module', 'Host entry is an ES module');
assert.equal(pkg.license, 'MIT', 'package declares its SPDX license');
assert.match(readText('LICENSE'), /^MIT License\r?\n/, 'MIT license text ships with the source');
assert.ok(readText('LICENSE').includes('Copyright (c) 2026 heneyin'), 'license names the copyright holder');
assert.equal(pkg.repository?.type, 'git');
assert.equal(pkg.repository?.url, 'git+https://github.com/heneyin/dsh-todolist.git');
assert.equal(pkg.bugs?.url, 'https://github.com/heneyin/dsh-todolist/issues');
assert.equal(pkg.homepage, 'https://github.com/heneyin/dsh-todolist#readme');
assert.equal(pkg.engines?.dsh, undefined, 'no engines.dsh gate by default; fix concrete breakage first');
assert.deepEqual(
  Object.keys(pkg.peerDependencies ?? {}).filter(
    (name) => name === '@deepseek-ai/dsh' || name.startsWith('@deepseek-ai/dsh-'),
  ),
  [],
  'no DSH peer dependency reintroduces a version gate',
);
assert.match(pkg.engines?.node ?? '', /^>=22\.19\.0$/, 'development Node version has a lower bound');
assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml');
assert.equal(pkg.dsh?.client?.platform, 'web');
assert.ok(Array.isArray(pkg.dsh?.client?.inject) && pkg.dsh.client.inject.length > 0);

const runtimeFiles = ['index.js', 'client.js', 'cordis.patch.yml', 'icon.svg', 'locale/en.json', 'locale/zh.json'];
for (const relative of runtimeFiles) {
  assert.ok(existsSync(join(root, relative)), relative + ' exists');
  assert.equal(readText(relative).includes('@local/'), false, relative + ' has no private package id');
}
assert.ok(
  readText('cordis.patch.yml').includes("name: '" + pkg.name + "'"),
  'Cordis patch resolves the public package name',
);
assert.ok(
  readText('client.js').includes("id: '" + pkg.name + "'"),
  'browser module id matches the package name',
);

for (const relative of ['index.js', 'client.js', 'cordis.patch.yml', 'icon.svg']) {
  assert.ok(pkg.files.includes(relative), 'files whitelist includes ' + relative);
}
assert.ok(pkg.files.includes('locale/*.json'), 'files whitelist includes locale resources');
for (const relative of ['README.md', 'README.en.md', 'CONTRIBUTING.md', 'SECURITY.md', 'LICENSE']) {
  assert.ok(pkg.files.includes(relative), 'files whitelist includes ' + relative);
  assert.ok(existsSync(join(root, relative)), relative + ' exists');
}

for (const [subpath, target] of Object.entries(pkg.exports)) {
  if (target.includes('*')) {
    assert.ok(target.startsWith('./locale/') && target.endsWith('/*.json'), 'only locale exports use a wildcard');
    continue;
  }
  assert.ok(target.startsWith('./'), subpath + ' export stays inside the package');
  assert.ok(existsSync(join(root, target)), subpath + ' export target exists: ' + target);
}
assert.equal(pkg.exports['./icon'], './icon.svg');
assert.equal(pkg.exports['./locale/*.json'], './locale/*.json');

const localeFiles = readdirSync(join(root, 'locale')).filter((name) => name.endsWith('.json')).sort();
assert.deepEqual(localeFiles, ['en.json', 'zh.json']);
for (const name of localeFiles) {
  const locale = JSON.parse(readText('locale/' + name));
  assert.ok(locale.meta && typeof locale.meta.title === 'string' && locale.meta.title.trim() !== '', name + ' title is set');
  assert.ok(
    typeof locale.meta.description === 'string' && locale.meta.description.trim() !== '',
    name + ' description is set',
  );
}

const icon = readText('icon.svg');
assert.ok(icon.trimStart().startsWith('<svg ') && icon.trimEnd().endsWith('</svg>'), 'icon is SVG');
assert.ok(statSync(join(root, 'icon.svg')).size <= 256 * 1024, 'icon stays inside the DSH size budget');

assert.equal(pkg.scripts?.test, 'node test/smoke.mjs && node test/component.mjs && node test/package.mjs');
assert.equal(pkg.scripts?.prepack, 'npm test', 'packing a release runs the tests first');
const host = await import(pathToFileURL(join(root, 'index.js')).href);
assert.equal(typeof host.apply, 'function', 'Host half exports apply');

console.log('package: ok —', pkg.name + '@' + pkg.version, 'with', localeFiles.length, 'locales and', runtimeFiles.length, 'runtime files');
