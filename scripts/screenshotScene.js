// What the docs' pictures show: a hub's page of public games, with players, rooms and an open game that are all made up

const DAY = 24 * 60 * 60;
const MB = 1048576;

const report = (rooms, { games = rooms.length, connections, memory, metrics = [] }) => ({
	connections,
	games,
	players: rooms.reduce((sum, { players }) => sum + players, 0),
	uptime: DAY,
	memory: memory * MB,
	metrics,
	rooms: rooms.map(({ name, players }, index) => ({ id: `r${index}`, name, players, watch: `#/watch/r${index}` })),
});

/**
 * The games on the page, in its order: each cloned from GitHub for its own name, colors, icon, words and pictures.
 * `up` is how long it has run, in seconds, or null for one that's off; `behind` is how many commits it is held back.
 */
export const GAMES = [
	{
		id: 'void-driller',
		up: 3 * DAY,
		autoUpdate: true,
		report: report([{ name: 'Night shift', players: 2 }], { connections: 2, memory: 118 }),
	},
	{
		id: 'stick-wars',
		up: 2 * DAY,
		behind: 2,
		report: report([], { connections: 0, memory: 64 }),
	},
	{
		id: 'doodle-duel',
		up: 5 * 60 * 60,
		autoUpdate: true,
		open: true,
		report: report(
			[
				{ name: 'Everyone', players: 5 },
				{ name: 'Kitchen table', players: 3 },
			],
			{ connections: 9, memory: 71, metrics: [{ label: 'drawings today', value: 46 }] },
		),
	},
	{
		id: 'sorcery-and-savagery',
		up: 6 * DAY,
		report: report([{ name: 'Ashen Vale', players: 2 }], { connections: 2, memory: 83 }),
	},
	{ id: 'mic-drop', up: null },
];

/** Folders that look like games and aren't on the page yet, for Add a game to offer */
export const CANDIDATES = [
	{ id: 'moon-game', title: 'Moon Game' },
	{ id: 'lantern-quest', title: 'Lantern Quest' },
];

/** What the hub is told of its VPS. Nothing connects to it: .example.com is kept free of real machines */
export const VPS = {
	host: 'tunnel@games.example.com',
	public: 'games.example.com',
	publicBase: 8400,
	tunnelBase: 18400,
};
