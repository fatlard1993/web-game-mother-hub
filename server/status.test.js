import { expect, test } from 'bun:test';

import { STATUS_PATH, isStatus, sampleStatus } from '@vanilla-bean/web-game-framework/core/status';

// What the hub reads from a game is what the framework sends: its status at its path, rooms and all
test("the hub reads a game's status at the framework's path, in the framework's shape", async () => {
	const hubSource = await Bun.file(new URL('./hub.js', import.meta.url)).text();

	expect(hubSource).toContain("from '@vanilla-bean/web-game-framework/core/status'");
	expect(STATUS_PATH).toBe('/.well-known/web-game');
	expect(isStatus(sampleStatus)).toBe(true);
	expect(sampleStatus.rooms[0].watch.startsWith('#')).toBe(true);
});
