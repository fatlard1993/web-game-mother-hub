import { afterAll, beforeAll, expect, mock, test } from 'bun:test';
import { GlobalRegistrator } from '@happy-dom/global-registrator';

let GameCard;
const realFetch = globalThis.fetch;

beforeAll(async () => {
	GlobalRegistrator.register({ url: 'http://localhost/' });
	({ default: GameCard } = await import('./GameCard'));
});

afterAll(async () => {
	globalThis.fetch = realFetch;
	await GlobalRegistrator.unregister();
});

test("a game's action the hub refuses says what failed, and why", async () => {
	globalThis.fetch = mock(async () => Response.json({ error: 'The unit is masked' }, { status: 500 }));

	const card = new GameCard({
		game: {
			id: 'cards',
			name: 'Cards',
			databases: [],
			unit: { active: false, state: 'inactive' },
			health: {},
			look: { color: '#888' },
			about: {},
			port: 8000,
		},
		admin: true,
		exposure: { configured: false },
		appendTo: document.body,
	});

	await card.act('turnOn');

	expect(document.body.textContent).toContain("Couldn't turn Cards on: The unit is masked");

	card.destroy();
});

test("a game's rooms are on its card, each to watch here, and on the TV when there's one", async () => {
	const posted = [];

	globalThis.fetch = mock(async (url, { body }) => {
		posted.push([url, JSON.parse(body)]);

		return new Response(null, { status: 204 });
	});

	const game = {
		id: 'cards',
		name: 'Cards',
		unit: { active: true, state: 'active' },
		health: { ok: true },
		look: { color: '#888' },
		about: {},
		port: 8000,
		lanUrl: 'https://cards.home',
		report: {
			connections: 1,
			rooms: [
				{ id: 'abc', name: 'Friday', players: 1, watch: '#/watch/abc' },
				{ id: 'def', name: 'Unwatchable', players: 2, watch: null },
			],
		},
	};
	const card = new GameCard({ game, tv: true, appendTo: document.body });
	const [friday, unwatchable] = card.elem.querySelectorAll('.room');

	expect(friday.textContent).toContain('Friday');
	expect(friday.textContent).toContain('1 player');
	expect(friday.querySelector('a').href).toBe('https://cards.home/#/watch/abc');
	expect(unwatchable.textContent).toContain('2 players');
	expect(unwatchable.querySelector('a, button')).toBeNull();

	await card.watchOnTv(game.report.rooms[0]);
	expect(posted).toEqual([['/api/games/cards/tv', { room: 'abc' }]]);

	card.destroy();

	const noTv = new GameCard({ game, appendTo: document.body });

	expect(noTv.elem.querySelector('.room').textContent).not.toContain('On the TV');
	noTv.destroy();
});
