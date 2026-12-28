import { readdirSync } from 'fs';
import { join, relative, sep } from 'path';

const MODULES = join(__dirname, '../src/modules');

/** The one layout every module follows (see .specify/memory/constitution.md, VI). ESLint checks who imports whom. */
const LAYERS: Record<string, string[]> = {
  domain: ['entities', 'ports', 'rules'],
  application: ['dto', 'use-cases', 'services'],
  infrastructure: ['adapters', 'controllers', 'gateways', 'jobs', 'listeners', 'guards', 'interceptors', 'strategies'],
};

/** Where a file must be, by the end of its name. */
const PLACES: [RegExp, string][] = [
  [/\.entity\.ts$/, 'domain/entities'],
  [/\.port\.ts$/, 'domain/ports'],
  [/\.dto\.ts$/, 'application/dto'],
  [/\.use-case\.ts$/, 'application/use-cases'],
  [/\.repository\.ts$/, 'infrastructure/adapters'],
  [/\.(controller|presenter)\.ts$/, 'infrastructure/controllers'],
  [/\.gateway\.ts$/, 'infrastructure/gateways'],
  [/\.job\.ts$/, 'infrastructure/jobs'],
  [/\.listener\.ts$/, 'infrastructure/listeners'],
  [/\.module\.ts$/, 'infrastructure'],
];

describe.each(readdirSync(MODULES))('module %s', (name) => {
  const root = join(MODULES, name);
  const files = readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.ts'))
    .map((entry) => relative(root, join(entry.parentPath, entry.name)).split(sep).join('/'));

  it('keeps every file in a layer', () => {
    const misplaced = files.filter((file) => {
      const [layer, folder, ...rest] = file.split('/');
      if (!(layer in LAYERS) || !folder) return true;
      const isAtTop = rest.length === 0;
      return isAtTop ? !/^index\.ts$|\.module\.ts$/.test(folder) : rest.length > 1 || !LAYERS[layer].includes(folder);
    });
    expect(misplaced).toEqual([]);
  });

  it('keeps every kind of file in its folder', () => {
    const misplaced = files.flatMap((file) => {
      const place = PLACES.find(([ending]) => ending.test(file))?.[1];
      return place && file.slice(0, file.lastIndexOf('/')) !== place ? [`${file} belongs in ${place}`] : [];
    });
    expect(misplaced).toEqual([]);
  });
});
