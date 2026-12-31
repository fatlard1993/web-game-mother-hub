#!/usr/bin/env bun

import { existsSync, readFileSync, statSync } from 'fs';
import os from 'os';
import path from 'path';

import { buildClient, devConsole, handleExit, openDatabase, serve } from '@vanilla-bean/components/app';
import { isStatus } from '@vanilla-bean/web-game-framework/core/status';
import Argi from 'argi-cli';

import { createAuth } from './auth';
import { createCrashWatch, LEEWAYS } from './crashes';
import { createHub } from './hub';
import { createPaude } from './paude';
import { createRouter } from './router';
import { run } from './run';
import { createShots } from './shots';
import { createTv } from './tv';
import { createUnits } from './units';

handleExit();

// Each setting is a flag, or under bun-server@ (which runs plain `bun run start`) an environment variable, which
// dotfiles' mother-hub drop-in reads from the env file priv-config keeps
const env = process.env;

const { options } = new Argi({
	options: {
		port: { type: 'number', alias: 'p', defaultValue: Number(env.MOTHER_HUB_PORT) || 8036 },
		host: {
			type: 'string',
			defaultValue: env.MOTHER_HUB_HOST || '127.0.0.1',
			description: 'The address to listen on: loopback, behind Caddy (hub.home); 0.0.0.0 to answer the LAN directly',
		},
		database: {
			type: 'string',
			alias: 'd',
			defaultValue: path.join(os.homedir(), '.web-game-mother-hub.json'),
			description: 'Database json file to use',
		},
		projects: {
			type: 'string',
			defaultValue: path.join(os.homedir(), 'Projects'),
			description: 'Where to look for games to add',
		},
		password: { type: 'string', description: 'The password for this page (or set MOTHER_HUB_PASSWORD)' },
		'vps-host': {
			type: 'string',
			defaultValue: env.MOTHER_HUB_VPS_HOST,
			description: 'The VPS games are exposed through, as ssh knows it (a Host in ~/.ssh/config)',
		},
		'public-host': {
			type: 'string',
			defaultValue: env.MOTHER_HUB_PUBLIC_HOST,
			description: "The VPS's public address, as players will type it",
		},
		'vps-key': {
			type: 'string',
			defaultValue: env.MOTHER_HUB_VPS_KEY || path.join(os.homedir(), '.ssh', 'mother-hub-tunnel'),
			description: 'The key the tunnels reach the VPS with (dotfiles makes one, the VPS lets it forward and no more)',
		},
		'lan-names': {
			type: 'string',
			defaultValue: env.MOTHER_HUB_LAN_NAMES || path.join(os.homedir(), '.config', 'lan-names.urls'),
			description: "Each service's address on the LAN, a `port url` line apiece (dotfiles' lan-names writes it)",
		},
		'public-port-base': {
			type: 'number',
			defaultValue: Number(env.MOTHER_HUB_PUBLIC_PORT_BASE) || 9100,
			description: 'Exposed games get the ports after this',
		},
		'tunnel-port-base': {
			type: 'number',
			defaultValue: Number(env.MOTHER_HUB_TUNNEL_PORT_BASE) || 19100,
			description: "Tunnels listen on the VPS's loopback at the ports after this",
		},
		'update-at': {
			type: 'string',
			defaultValue: env.MOTHER_HUB_UPDATE_AT || '04:00',
			description: 'When, each night (HH:MM), the games set to update themselves are updated',
		},
		slots: {
			type: 'number',
			defaultValue: 8,
			description: 'How many games can have a public port, which each keeps until forgotten',
		},
		tv: {
			type: 'string',
			defaultValue: env.MOTHER_HUB_TV,
			description: "What opens a page on the TV, its {url} the page's (off without it)",
		},
	},
});

// Run from a package (paude's own copy of the hub) rather than a checkout, there's been no install to build the page
if (!existsSync(path.join(import.meta.dir, '../client/build/index.html')))
	await buildClient({
		entrypoints: [path.join(import.meta.dir, '../client/index.html')],
		outdir: path.join(import.meta.dir, '../client/build'),
	});

const db = await openDatabase({ path: options.database, defaults: { games: {} } });

const auth = await createAuth({
	db,
	password: options.password || env.MOTHER_HUB_PASSWORD,
	token: env.MOTHER_HUB_TOKEN || null,
});

const home = file => (file?.startsWith('~/') ? path.join(os.homedir(), file.slice(2)) : file);

// The LAN's names for what this machine serves, read again when the file changes (lan-names regenerates it): each
// port's address, and each name's port
let lanNames = { at: 0, urls: new Map(), ports: new Map() };

const readLanNames = () => {
	let changed = 0;

	try {
		changed = statSync(options['lan-names']).mtimeMs;
	} catch {
		// No names on this machine
	}

	if (changed !== lanNames.at) {
		const entries = [
			...(changed ? readFileSync(options['lan-names'], 'utf8') : '').matchAll(/^(\d+)\s+(https?:\/\/\S+)$/gm),
		];

		lanNames = {
			at: changed,
			urls: new Map(entries.map(([, at, url]) => [Number(at), url])),
			ports: new Map(entries.map(([, at, url]) => [new URL(url).hostname.replace(/\.home$/, ''), Number(at)])),
		};
	}

	return lanNames;
};

const lanUrl = port => readLanNames().urls.get(port) ?? null;
const lanNamePort = name => readLanNames().ports.get(name) ?? null;

const hubDir = path.resolve(import.meta.dir, '..');

const probe = async (url, timeout) => {
	try {
		// Not kept alive: a connection left open to a game would look like someone playing it
		const response = await fetch(url, {
			signal: AbortSignal.timeout(timeout),
			redirect: 'manual',
			keepalive: false,
			headers: { connection: 'close' },
		});
		const report = response.ok ? await response.json().catch(() => null) : null;

		// A report is a game's status in the framework's shape; anything else answering there only says it's up
		return { ok: response.status < 500, report: isStatus(report) ? report : null };
	} catch {
		return { ok: false };
	}
};

const units = createUnits({ run, projectsRoot: path.resolve(options.projects) });

const hub = createHub({
	db,
	units,
	// Where a hosted game is given its LAN name, on a machine that names them (the htpc: dotfiles' lan-names)
	lanNames: {
		dir: home(env.MOTHER_HUB_LAN_NAMES_DIR) || null,
		refresh: env.MOTHER_HUB_LAN_NAMES_REFRESH?.replace(/(^|\s)~\//g, `$1${os.homedir()}/`) || null,
	},
	run,
	probe,
	shots: createShots({ dir: path.join(path.dirname(db.path), '.web-game-mother-hub-shots'), run }),
	projectsRoot: path.resolve(options.projects),
	// The hub runs as bun-server@<its folder> on the htpc, and isn't one of the games
	selfId: path.basename(hubDir),
	lanUrl,
	lanNamePort,
	selfPort: options.port,
	hubDir,
	resetsDir: path.join(path.dirname(db.path), '.web-game-mother-hub-resets'),
	exposure: {
		sshHost: options['vps-host'] ?? null,
		publicHost: options['public-host'] ?? null,
		publicPortBase: options['public-port-base'],
		tunnelPortBase: options['tunnel-port-base'],
		slots: options.slots,
		// Used when it's there; without it ssh offers whatever keys it has
		identity: existsSync(options['vps-key']) ? options['vps-key'] : null,
	},
});

if (!/^([01]?\d|2[0-3]):[0-5]\d$/.test(options['update-at']))
	throw new Error('MOTHER_HUB_UPDATE_AT is HH:MM, as 04:00');

// Crashes handed to Claude in paude, on a machine set up for it (the htpc); off unless asked for
const onCrash = env.MOTHER_HUB_ON_CRASH || 'off';

if (!LEEWAYS.includes(onCrash)) throw new Error(`MOTHER_HUB_ON_CRASH is ${LEEWAYS.join(', ')}, not "${onCrash}"`);

await serve({
	hostname: options.host,
	port: options.port,
	router: createRouter({
		hub,
		auth,
		projectsRoot: options.projects,
		pageRoot: path.join(hubDir, 'client/build'),
		tv: createTv({ command: options.tv }),
	}),
});

// A minute after starting, every game is fetched so its card's counts are right, but nothing's updated: that's the
// night's to do
setTimeout(
	() => hub.autoUpdateRound({ updating: false }).catch(error => console.error('Fetching the games failed', error)),
	60_000,
);
hub.startNightlyUpdates(options['update-at']);

if (onCrash !== 'off')
	createCrashWatch({
		db,
		units,
		run,
		busy: hub.busy,
		leeway: onCrash,
		paude: createPaude({
			url: env.MOTHER_HUB_PAUDE_URL || 'http://127.0.0.1:8044',
			token: env.MOTHER_HUB_PAUDE_TOKEN || null,
			tokenFile: home(env.MOTHER_HUB_PAUDE_TOKEN_FILE || '~/.paude/local-token'),
			browserUrl: env.MOTHER_HUB_PAUDE_BROWSER_URL || null,
		}),
	}).start();

devConsole();
