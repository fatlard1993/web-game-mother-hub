import { describe, expect, test } from 'bun:test';

import { createTv, tvArgv, watchUrl } from './tv';

const game = {
	name: 'Void Driller',
	port: 8000,
	lanUrl: 'https://void-driller.home',
	report: { rooms: [{ id: 'abc', name: 'Friday', players: 2, watch: '#/watch/abc' }] },
};

test("the page's address goes where the command says, or last", () => {
	expect(tvArgv('env DISPLAY=:0 chromium --app={url}', 'u')).toEqual([
		'env',
		'DISPLAY=:0',
		'chromium',
		'--app={url}',
		'u',
	]);
	expect(tvArgv('firefox {url} --kiosk', 'u')).toEqual(['firefox', 'u', '--kiosk']);
});

describe('watchUrl', () => {
	test("a room's watch screen, on the game's LAN address, else its port here", () => {
		expect(watchUrl(game, 'abc')).toBe('https://void-driller.home/#/watch/abc');
		expect(watchUrl({ ...game, lanUrl: null }, 'abc')).toBe('http://127.0.0.1:8000/#/watch/abc');
	});

	test("a room that isn't going, or a game that is off, is not found", () => {
		expect(() => watchUrl(game, 'nope')).toThrow('Void Driller has no room nope going');
		expect(() => watchUrl({ ...game, report: null }, 'abc')).toThrow('no room abc');
	});

	test("a report can't send the TV off the game's own address", () => {
		for (const watch of [null, 'https://elsewhere.example/', '//elsewhere.example/'])
			expect(() => watchUrl({ ...game, report: { rooms: [{ id: 'abc', name: 'Friday', watch }] } }, 'abc')).toThrow(
				'no screen to watch Friday',
			);
	});
});

describe('createTv', () => {
	const exitingWith = (code, stderr = '') => {
		const calls = [];
		const spawn = argv => {
			calls.push(argv);

			return { exited: Promise.resolve(code), stderr: new Response(stderr).body, unref: () => {} };
		};

		return { spawn, calls };
	};

	test('is off without a command', async () => {
		const tv = createTv({ command: '  ' });

		expect(tv.configured).toBe(false);
		expect(tv.open('http://x/')).rejects.toThrow('No TV is set up');
	});

	test('runs the command with the page, and a quick success is a success', async () => {
		const { spawn, calls } = exitingWith(0);

		await createTv({ command: 'open-it', spawn }).open('http://x/');

		expect(calls).toEqual([['open-it', 'http://x/']]);
	});

	test('a browser still running after a moment has opened it', async () => {
		let unrefed = false;
		const spawn = () => ({
			exited: new Promise(() => {}),
			stderr: new Response('').body,
			unref: () => (unrefed = true),
		});

		await createTv({ command: 'browser', spawn, settleMs: 10 }).open('http://x/');

		expect(unrefed).toBe(true);
	});

	test('a command that fails says why', async () => {
		const { spawn } = exitingWith(1, 'cannot open display :0\n');

		expect(createTv({ command: 'browser', spawn }).open('http://x/')).rejects.toThrow(
			"Couldn't open it on the TV (exit 1): cannot open display :0",
		);
	});

	test("a command that isn't there says so", async () => {
		const tv = createTv({ command: 'no-such-browser-anywhere' });

		expect(tv.open('http://x/')).rejects.toThrow("Couldn't open it on the TV");
	});
});
