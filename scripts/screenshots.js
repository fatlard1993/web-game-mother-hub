// The docs' pictures, taken in Chrome from a throwaway hub. The hub's work is real services, tunnels and saves, so the
// one here is shut in: its home, projects and database are a temporary folder, and the only commands it can find are
// stand-ins that answer and do nothing, beside git and bun. It can't reach this machine's systemd, ssh or games. A
// shot that shows this computer's name, user or address fails instead of being saved.
//
//   bun run screenshots              every shot, into img/
//   bun run screenshots home phone   only the shots named
import { chmod, cp, mkdir, mkdtemp, rm, symlink } from 'fs/promises';
import os from 'os';
import path from 'path';

import { STATUS_PATH } from '@vanilla-bean/web-game-framework/core/status';
import puppeteer from 'puppeteer-core';

import { CANDIDATES, GAMES, VPS } from './screenshotScene';

const ROOT = path.join(import.meta.dir, '..');
const PICTURES = path.join(ROOT, 'img');
const DEADLINE_MS = 60_000;
const PASSWORD = 'staged';
const TOKEN = 'staged-token';
// Two cards across, each wide enough for a room's whole name
const DESKTOP = { width: 1000, height: 800, deviceScaleFactor: 2 };
const PHONE = { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const CHROMES = [
	process.env.CHROME,
	'/usr/bin/google-chrome',
	'/usr/bin/chromium',
	'/usr/bin/chromium-browser',
	'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];
// What a card is made from; the rest of a game's repository stays on GitHub
const CARD_FILES = ['/*.*', '/client/*.*', '/img/'];

const folder = await mkdtemp(path.join(os.tmpdir(), 'mother-hub-screenshots-'));
const bin = path.join(folder, 'bin');
const projects = path.join(folder, 'Projects');
const hubDir = path.join(folder, 'web-game-mother-hub');
const stubs = [];

let browser;
let hub;
let cleaning;

// Once: an interrupt closes the browser, and the shot that breaks gets here too
const cleanUp = () =>
	(cleaning ??= (async () => {
		await browser?.close();
		hub?.kill();
		await hub?.exited;
		await Promise.all(stubs.map(stub => stub.stop(true)));
		await rm(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
	})());

const deadline = setTimeout(() => {
	console.error(`Not done after ${DEADLINE_MS / 1000}s: given up`);
	cleanUp().finally(() => process.exit(1));
}, DEADLINE_MS);

for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => cleanUp().finally(() => process.exit(1)));

const command = async (name, script = '') => {
	await Bun.write(path.join(bin, name), `#!/bin/sh\n${script}\n`);
	await chmod(path.join(bin, name), 0o755);
};

const shown = up =>
	[
		'LoadState=loaded',
		`ActiveState=${up ? 'active' : 'inactive'}`,
		`SubState=${up ? 'running' : 'dead'}`,
		'NRestarts=0',
		up && `ActiveEnterTimestamp=@${Math.floor(Date.now() / 1000) - up}`,
	]
		.filter(Boolean)
		.map(line => `echo ${line}`)
		.join('; ');

const standIns = () =>
	Promise.all([
		command(
			'systemctl',
			[
				'case "$*" in',
				`*list-units*) ${GAMES.map(({ id }) => `echo "bun-server@${id}.service loaded active running"`).join('; ')};;`,
				'*--property=ControlGroup*) ;;',
				...GAMES.map(({ id, up }) => `*"show bun-server@${id} "*) ${shown(up)};;`),
				`*"show mother-hub-tunnel-"*) ${shown(60 * 60)};;`,
				'esac',
			].join('\n'),
		),
		...['ssh', 'ss', 'journalctl', 'loginctl', 'tv'].map(name => command(name)),
		symlink(Bun.which('git'), path.join(bin, 'git')),
	]);

const git = async (...argv) => {
	const child = Bun.spawn(['git', ...argv], { stdout: 'ignore', stderr: 'pipe' });

	if ((await child.exited) !== 0) throw new Error(`git ${argv.join(' ')}: ${await new Response(child.stderr).text()}`);
};

const cloneGame = async ({ id, behind = 0 }) => {
	const dir = path.join(projects, id);
	const depth = String(behind + 1);

	await git(
		...['clone', '--quiet', '--depth', depth, '--filter=blob:none', '--no-checkout'],
		...[`https://github.com/fatlard1993/${id}.git`, dir],
	);
	await git('-C', dir, 'sparse-checkout', 'set', '--no-cone', ...CARD_FILES);
	if (behind) await git('-C', dir, 'update-ref', 'HEAD', `HEAD~${behind}`);
	// Its files are fetched together this way; a checkout of a path fetches them one at a time
	await git('-C', dir, 'reset', '--quiet', '--hard');
};

// A game's stand-in on its port, saying how it's doing as the game would
const serveGames = async () => {
	let port = 4100;

	for (const { id, up, report } of GAMES) {
		let stub;

		while (!stub) {
			try {
				stub = Bun.serve({
					port,
					hostname: '127.0.0.1',
					fetch: ({ url }) =>
						new URL(url).pathname === STATUS_PATH && report ? Response.json(report) : new Response('A game'),
				});
			} catch (error) {
				if (error.code !== 'EADDRINUSE') throw error;
				port++;
			}
		}

		await Bun.write(
			path.join(folder, `.config/systemd/user/bun-server@${id}.service.d/port.conf`),
			`[Service]\nEnvironment=PORT=${port++}\n`,
		);

		if (up) stubs.push(stub);
		else await stub.stop(true);
	}
};

const freePort = async () => {
	const probe = Bun.serve({ port: 0, fetch: () => new Response() });
	const { port } = probe;

	await probe.stop(true);

	return port;
};

const startHub = async () => {
	// A copy, so the page is built fresh and a build in this checkout is left as it is
	await Promise.all([
		cp(path.join(ROOT, 'server'), path.join(hubDir, 'server'), { recursive: true }),
		cp(path.join(ROOT, 'client'), path.join(hubDir, 'client'), {
			recursive: true,
			filter: source => source !== path.join(ROOT, 'client/build'),
		}),
		cp(path.join(ROOT, 'package.json'), path.join(hubDir, 'package.json')),
	]);
	await symlink(path.join(ROOT, 'node_modules'), path.join(hubDir, 'node_modules'));

	const port = await freePort();

	hub = Bun.spawn(
		[
			process.execPath,
			'server/index.js',
			...['--port', String(port), '--password', PASSWORD, '--tv', 'tv {url}'],
			...['--database', path.join(folder, 'hub.json'), '--projects', projects],
			...['--lan-names', path.join(folder, 'no-names'), '--vps-key', path.join(folder, 'no-key')],
			...['--vps-host', VPS.host, '--public-host', VPS.public],
			...['--public-port-base', String(VPS.publicBase), '--tunnel-port-base', String(VPS.tunnelBase)],
		],
		{
			cwd: hubDir,
			// Nothing of this shell's: not its PATH, its hub's settings, nor its way to systemd
			env: { PATH: bin, HOME: folder, TMPDIR: folder, NODE_ENV: 'production', TZ: 'UTC', MOTHER_HUB_TOKEN: TOKEN },
			stdin: 'ignore',
			stdout: 'ignore',
			stderr: 'inherit',
		},
	);

	const url = `http://localhost:${port}`;

	for (let tries = 0; tries < 100; tries++) {
		if (await fetch(url).catch(() => null)) return url;
		await Bun.sleep(100);
	}

	throw new Error("The hub didn't start");
};

const setScene = async url => {
	const ask = async (method, route, body) => {
		const response = await fetch(`${url}/api/games${route}`, {
			method,
			headers: { authorization: `Bearer ${TOKEN}` },
			body: body && JSON.stringify(body),
		});

		if (!response.ok) throw new Error(`${method} ${route}: ${await response.text()}`);

		return response.json();
	};

	const listed = await ask('GET', '');
	const missing = GAMES.filter(({ id }) => !listed.some(game => game.id === id));

	if (missing.length) throw new Error(`Not on the page: ${missing.map(({ id }) => id).join(', ')}`);

	for (const { id, autoUpdate, open } of GAMES) {
		if (autoUpdate) await ask('PATCH', `/${id}`, { autoUpdate });
		if (!open) continue;

		await ask('POST', `/${id}/expose`);

		while ((await ask('GET', `/${id}`)).operation.running) await Bun.sleep(100);
		if (!(await ask('GET', `/${id}`)).exposed) throw new Error(`${id} didn't open`);
	}
};

try {
	await Promise.all([mkdir(bin), mkdir(projects), mkdir(PICTURES, { recursive: true })]);
	await Promise.all([
		standIns(),
		serveGames(),
		...GAMES.map(cloneGame),
		...CANDIDATES.map(({ id, title }) =>
			Bun.write(
				path.join(projects, id, 'package.json'),
				JSON.stringify({ name: id, scripts: { start: 'bun server.js' }, webGame: { title } }),
			),
		),
	]);

	const url = await startHub();

	await setScene(url);

	browser = await puppeteer.launch({
		executablePath: CHROMES.find(candidate => candidate && Bun.file(candidate).size),
		userDataDir: path.join(folder, 'chrome'),
		env: { ...process.env, TMPDIR: folder, TZ: 'UTC' },
		pipe: true,
		args: ['--lang=en-US'],
	});

	const addresses = Object.values(os.networkInterfaces())
		.flat()
		.filter(({ internal }) => !internal)
		.map(({ address }) => address);
	const secrets = [...addresses, os.hostname(), os.userInfo().username].map(
		secret => new RegExp(`(?<![\\w.])${secret.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w.])`, 'i'),
	);

	const openPage = async ({ admin = false, viewport = DESKTOP } = {}) => {
		const page = await (await browser.createBrowserContext()).newPage();

		page.setDefaultTimeout(15_000);
		await page.setViewport(viewport);
		await page.setRequestInterception(true);
		page.on('request', request =>
			request.url().startsWith('http') && new URL(request.url()).origin !== url ? request.abort() : request.continue(),
		);
		page.on('pageerror', error => console.error(`A page failed: ${error.message}`));

		await page.goto(url);

		if (admin) {
			await page.evaluate(
				password => fetch('/api/session', { method: 'POST', body: JSON.stringify({ password }) }),
				PASSWORD,
			);
			await page.reload();
		}

		await page.waitForFunction(count => document.querySelectorAll('.tile').length === count, {}, GAMES.length);
		await page.evaluate(() => document.fonts.ready);

		return page;
	};

	/** Waits for what is opening, fading or loading to finish, so it is pictured as it ends up */
	const settled = async page => {
		await Bun.sleep(400);
		await page.waitForFunction(
			() =>
				document
					.getAnimations()
					.every(
						({ effect, playState }) => playState !== 'running' || effect.getComputedTiming().endTime === Infinity,
					) &&
				[...document.images].every(image => {
					const { top, bottom } = image.getBoundingClientRect();

					return image.complete || bottom < 0 || top > innerHeight;
				}),
		);
	};

	/** The page's picture, once nothing of this computer is in it and nothing is still moving */
	const picture = async (page, options) => {
		await settled(page);

		const seen = await page.evaluate(() =>
			[
				document.body.innerText,
				...[...document.querySelectorAll('input, textarea')].map(field => field.value),
				...[...document.querySelectorAll('a')].map(link => link.href),
			].join('\n'),
		);
		const secret = secrets.find(each => each.test(seen));

		if (secret) throw new Error(`The page shows something of this computer's own: ${secret}`);

		return page.screenshot(options);
	};

	/** A game's card, found by its name's id: the cards are in the scene's order */
	const cardOf = async (page, id) => {
		const cards = await page.$$('.tile');
		const card = await cards[GAMES.findIndex(game => game.id === id)].evaluateHandle(
			tile => tile.closest('.body').parentElement,
		);

		await card.scrollIntoView();

		return card.asElement();
	};

	const boxOf = async (page, element, margin = 12) => {
		await settled(page);

		const { x, y, width, height } = await element.boundingBox();

		return { x: x - margin, y: y - margin, width: width + margin * 2, height: height + margin * 2 };
	};

	const cardShot = async (page, id) => {
		await cardOf(page, id);

		return picture(page, { clip: await boxOf(page, await cardOf(page, id)) });
	};

	const press = async (within, name) => {
		const button = await within.evaluateHandle(
			(element, wanted) =>
				[...element.querySelectorAll('button, a')].find(each =>
					[each.textContent.trim(), each.ariaLabel].includes(wanted),
				),
			name,
		);

		if (!button.asElement()) throw new Error(`Nothing called ${name} to press`);
		await button.asElement().click();
	};

	const dialogShot = async page => {
		const dialog = await page.waitForSelector('dialog[open]');

		return picture(page, { clip: await boxOf(page, dialog, 0) });
	};

	const tall = { ...DESKTOP, height: 2400 };

	const shots = {
		home: async () => picture(await openPage({ viewport: { ...DESKTOP, height: 900, deviceScaleFactor: 1.5 } })),

		phone: async () => picture(await openPage({ viewport: PHONE })),

		admin: async () => cardShot(await openPage({ admin: true, viewport: tall }), 'stick-wars'),

		rooms: async () => cardShot(await openPage({ viewport: tall }), 'doodle-duel'),

		open: async () => cardShot(await openPage({ admin: true, viewport: tall }), 'doodle-duel'),

		ask: async () => {
			const page = await openPage({ admin: true });

			// Only the question: it is never answered
			await press(await cardOf(page, 'void-driller'), 'Open to the internet');

			return dialogShot(page);
		},

		about: async () => {
			const page = await openPage({ viewport: { ...DESKTOP, height: 900 } });

			await press(await cardOf(page, 'stick-wars'), 'Read about it');
			await page.waitForSelector('dialog[open] .stage img');

			return dialogShot(page);
		},

		add: async () => {
			const page = await openPage({ admin: true });

			await press(await page.$('body'), 'Add a game');
			await page.waitForSelector('dialog[open]');
			// The first game offered has the focus, and its folder in a tooltip over the rest
			await page.focus('dialog[open] input');

			return dialogShot(page);
		},
	};

	const wanted = process.argv.slice(2);
	const unknown = wanted.filter(name => !shots[name]);

	if (unknown.length)
		throw new Error(`No shot called ${unknown.join(', ')}. The shots: ${Object.keys(shots).join(', ')}`);

	await Promise.all(
		(wanted.length ? wanted : Object.keys(shots)).map(async name => {
			await Bun.write(path.join(PICTURES, `${name}.png`), await shots[name]());
			console.log(`img/${name}.png`);
		}),
	);
} finally {
	clearTimeout(deadline);
	await cleanUp();
}
