import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildSite } from '@vanilla-bean/components/app/docsSite';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

import { pageOrder, site } from './site';

const root = join(import.meta.dir, '..');

test("the pages follow the README's Learn more, then any it leaves out", () => {
	const readme =
		'# Mother Hub\n\nSee [Running it](docs/running.md).\n\n## Learn more\n\n- [Playing](docs/playing.md)\n- [Running it](docs/running.md)\n';

	expect(pageOrder(readme, ['docs/code.md', 'docs/running.md', 'docs/playing.md'])).toEqual([
		'docs/playing.md',
		'docs/running.md',
		'docs/code.md',
	]);
});

describe('the docs themselves', () => {
	let outdir;
	let pages;

	// The build throws on a link to no page or section, and on a picture that isn't there
	beforeAll(async () => {
		outdir = mkdtempSync(join(tmpdir(), 'docs-site-'));
		pages = await buildSite(site, { root, shell: join(root, 'site/index.html'), outdir });
	});

	afterAll(() => rmSync(outdir, { recursive: true, force: true }));

	test('every page is built, and a link to a section stays on its page', () => {
		for (const { route } of pages) {
			const html = readFileSync(join(outdir, route, 'index.html'), 'utf8');

			expect(html).toContain('<main id="plain-page">');
			expect(html).not.toMatch(/href="#/);
		}
	});

	test('a link to a file on GitHub names one the repository has', () => {
		const files = pages.flatMap(({ html }) =>
			[...html.matchAll(new RegExp(`href="${site.repository}/blob/main/([^"#]+)`, 'g'))].map(([, file]) => file),
		);

		expect(files.filter(file => !existsSync(join(root, file)))).toEqual([]);
	});

	test('every picture named is in img/, says what it shows, and none is left over', () => {
		const written = pages.map(({ source }) => readFileSync(join(root, source), 'utf8'));
		const all = pattern => written.flatMap(markdown => [...markdown.matchAll(pattern)].map(([, found]) => found));
		const pictures = [
			...all(/!\[[^\]]+\]\((?:\.\.\/)?img\/([^)]+)\)/g),
			...all(/<img src="(?:\.\.\/)?img\/([^"]+)" alt="[^"]+"/g),
		];

		expect(pictures).toHaveLength(all(/(!\[|<img)/g).length);
		expect([...new Set(pictures)].sort()).toEqual(readdirSync(join(root, 'img')).sort());
	});

	test("the README's Learn more names every page", () => {
		const learnMore = readFileSync(join(root, 'README.md'), 'utf8').split('## Learn more')[1];

		expect(pages.slice(1).filter(({ source }) => !learnMore.includes(`](${source})`))).toEqual([]);
	});
});
