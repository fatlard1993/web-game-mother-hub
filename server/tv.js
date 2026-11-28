import { ValidationError } from '@vanilla-bean/components/app';

// A browser that's still running this long after it was started has opened the page; one that hands the page to a
// browser already open exits sooner, and one that can't start fails sooner
const SETTLE_MS = 3000;
// What's kept of a failed command's output, to say why
const TAIL_CHARS = 2000;

class NotFoundError extends Error {
	status = 404;
}

class TvError extends Error {
	status = 502;
}

// The words of MOTHER_HUB_TV, split on spaces, with the page's address in place of `{url}`, or after them all when no
// word is `{url}`
export const tvArgv = (command, url) => {
	const words = command.trim().split(/\s+/);

	return words.includes('{url}') ? words.map(word => (word === '{url}' ? url : word)) : [...words, url];
};

// Where a room of a game is watched from: the game's own screen for it, on the game's own address, which is the
// only place a game's report can send the TV
export const watchUrl = (game, roomId) => {
	const room = game.report?.rooms?.find(({ id }) => id === roomId);

	if (!room) throw new NotFoundError(`${game.name} has no room ${roomId} going`);

	if (typeof room.watch !== 'string' || !room.watch.startsWith('#'))
		throw new ValidationError(`${game.name} has no screen to watch ${room.name ?? roomId} from`);

	return new URL(room.watch, game.lanUrl ?? `http://127.0.0.1:${game.port}`).href;
};

// The TV: the screen the htpc shows. A page is put on it by running the command it's set up with (MOTHER_HUB_TV),
// and it's off without one. The browser the command starts outlives the call, so the command is given a few
// seconds: a failure in that time is said, and anything still running then is taken to have opened the page.
export const createTv = ({ command = null, spawn = Bun.spawn, settleMs = SETTLE_MS } = {}) => ({
	configured: !!command?.trim(),

	open: async url => {
		if (!command?.trim()) throw new ValidationError('No TV is set up: MOTHER_HUB_TV says how to open a page on it');

		let child;

		try {
			child = spawn(tvArgv(command, url), { stdin: 'ignore', stdout: 'ignore', stderr: 'pipe' });
		} catch (error) {
			throw new TvError(`Couldn't open it on the TV: ${error.message}`);
		}

		let tail = '';

		// Drained for as long as the browser runs, so a chatty one never fills the pipe and stalls
		const reading = (async () => {
			const decoder = new TextDecoder();

			for await (const chunk of child.stderr)
				tail = (tail + decoder.decode(chunk, { stream: true })).slice(-TAIL_CHARS);
		})().catch(() => {});

		const code = await Promise.race([child.exited, Bun.sleep(settleMs).then(() => null)]);

		if (code === null || code === 0) {
			child.unref?.();

			return;
		}

		await reading;

		throw new TvError(`Couldn't open it on the TV (exit ${code})${tail.trim() ? `: ${tail.trim()}` : ''}`);
	},
});
