import { Button, Card, Code, Component, Dialog, Elem, Link, Notify, styled } from '@vanilla-bean/components';

import { editGame, failure, gameAction, watchOnTv } from './api';
import { capitalize, exposureState, gameState, reportChips } from './gameState';

const LIGHTS = {
	up: 'success',
	busy: 'info',
	starting: 'info',
	silent: 'warning',
	crashing: 'danger',
	off: null,
	open: 'success',
	connecting: 'info',
	waiting: 'warning',
	failing: 'danger',
	closed: null,
};

// What each of a game's actions does, said when it fails: `Couldn't ${doing(name)}: ${reason}`
const DOING = {
	update: name => `update ${name}`,
	check: name => `check ${name} for updates`,
	expose: name => `open ${name} to the internet`,
	conceal: name => `close ${name} to the internet`,
	turnOn: name => `turn ${name} on`,
	turnOff: name => `turn ${name} off`,
	restart: name => `restart ${name}`,
	reset: name => `reset ${name}`,
};

const StyledCard = styled(
	Card,
	({ colors, fontSize, radius, space }) => `
		/* --game-color is set per card, from the game's own manifest */
		display: flex;
		flex-direction: column;
		padding: 0;
		overflow: hidden;

		.body {
			display: flex;
			flex-direction: column;
			gap: ${space.sm};
			padding: ${space.md};
		}

		.cover {
			display: block;
			padding: 0;
			border: none;
			border-radius: 0;
			cursor: pointer;
			aspect-ratio: 21 / 9;
			overflow: hidden;
			background: ${colors.alpha(colors.vantablack, 0.4)};
		}

		.cover img {
			width: 100%;
			height: 100%;
			object-fit: cover;
			object-position: top;
			transition: transform 0.4s, filter 0.3s;
		}

		/* A live picture is the game's start screen, whose middle is where the game is */
		.cover.live img {
			object-position: center;
		}

		.cover:hover img {
			transform: scale(1.03);
		}

		&.off .cover img {
			filter: grayscale(0.6) brightness(0.75);
		}

		.blurb {
			margin: 0;
			color: ${colors.muted};
			font-size: ${fontSize.sm};
			line-height: 1.4;
			display: -webkit-box;
			-webkit-line-clamp: 3;
			-webkit-box-orient: vertical;
			overflow: hidden;
		}
		border-top: 3px solid var(--game-color);
		background-image: linear-gradient(
			165deg,
			color-mix(in srgb, var(--game-color) 24%, transparent),
			transparent 55%
		);
		transition: filter 0.3s;

		&.off {
			background-image: linear-gradient(
				165deg,
				color-mix(in srgb, var(--game-color) 8%, transparent),
				transparent 55%
			);
		}

		&.off .tile {
			filter: grayscale(0.6) brightness(0.8);
		}

		.title {
			display: flex;
			align-items: center;
			gap: ${space.sm};
		}

		.title .name {
			display: flex;
			flex-direction: column;
			min-width: 0;
		}

		.title .name strong {
			font-size: ${fontSize.lg};
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		.title a {
			margin-left: auto;
			align-self: flex-start;
			font-size: ${fontSize.sm};
		}

		.tile {
			position: relative;
			flex: none;
			display: flex;
			align-items: center;
			justify-content: center;
			width: 52px;
			height: 52px;
			border-radius: ${radius.lg};
			background: var(--game-color);
			box-shadow: 0 2px 10px color-mix(in srgb, var(--game-color) 45%, transparent);
			font-size: ${fontSize.xxl};
			font-weight: bold;
			color: ${colors.white};
			text-shadow: 0 1px 2px ${colors.alpha(colors.vantablack, 0.6)};
			transition: filter 0.3s;
		}

		.tile img {
			width: 70%;
			height: 70%;
			object-fit: contain;
			image-rendering: pixelated;
		}

		.tile .light {
			position: absolute;
			right: -4px;
			bottom: -4px;
			width: 14px;
			height: 14px;
			border: 2px solid ${colors.surface};
		}

		.metrics {
			display: flex;
			flex-wrap: wrap;
			gap: ${space.xs};
		}

		.metrics:empty {
			display: none;
		}

		.chip {
			display: inline-flex;
			align-items: baseline;
			gap: ${space.xs};
			padding: ${space.xs} ${space.sm};
			border-radius: ${radius.pill};
			background: ${colors.alpha(colors.white, 0.06)};
			font-size: ${fontSize.sm};
		}

		.chip b {
			font-variant-numeric: tabular-nums;
		}

		.chip span {
			color: ${colors.muted};
		}

		.chip.lead {
			background: color-mix(in srgb, var(--game-color) 30%, transparent);
		}

		.chip.lead span {
			color: inherit;
		}

		.chip.quiet {
			background: none;
			padding-inline: 0;
		}

		.rooms {
			display: flex;
			flex-direction: column;
			gap: ${space.xs};
		}

		.rooms:empty {
			display: none;
		}

		.room {
			display: flex;
			align-items: center;
			gap: ${space.sm};
			font-size: ${fontSize.sm};
		}

		.room .room-name {
			flex: 1;
			min-width: 0;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		.row {
			display: flex;
			align-items: center;
			gap: ${space.sm};
			flex-wrap: wrap;
		}

		.muted {
			color: ${colors.muted};
			font-size: ${fontSize.sm};
		}

		.light {
			flex: none;
			width: 0.7em;
			height: 0.7em;
			border-radius: 50%;
			background: ${colors.gray};
		}

		.light.success { background: ${colors.success}; box-shadow: 0 0 6px ${colors.success}; }
		.light.info { background: ${colors.info}; }
		.light.warning { background: ${colors.warning}; }
		.light.danger { background: ${colors.danger}; box-shadow: 0 0 6px ${colors.danger}; }

		pre {
			margin: 0;
			max-height: 10em;
			overflow: auto;
			font-size: ${fontSize.xs};
			white-space: pre-wrap;
			background: ${colors.alpha(colors.vantablack, 0.3)};
			padding: ${space.xs};
		}

		.error { color: ${colors.light(colors.danger)}; }
	`,
);

// The address to send someone for a game night, or, where the browser won't copy (a page not over https), the address
// said out loud to copy by hand
const copyAddress = url =>
	navigator.clipboard
		?.writeText(url)
		.then(() => new Notify({ intent: 'success', content: `Copied ${url}` }))
		.catch(() => new Notify({ intent: 'warning', content: `Couldn't copy it here; the address is ${url}` })) ??
	new Notify({ intent: 'warning', content: `Couldn't copy it here; the address is ${url}` });

const light = key => new Elem({ addClass: ['light', LIGHTS[key]].filter(Boolean) });

const ago = stamp => {
	const minutes = Math.round((Date.now() - Date.parse(stamp)) / 60_000);

	if (minutes < 1) return 'just now';

	return minutes < 60 ? `${minutes}m ago` : `${Math.round(minutes / 60)}h ago`;
};

export default class GameCard extends StyledCard {
	static schema = {
		game: {},
		admin: {},
		exposure: {},
		tv: {},
		onChanged: {},
		onSettings: {},
		onLogs: {},
		onAbout: {},
	};

	async setAutoUpdate(on) {
		const { game, onChanged } = this.options;
		const response = await editGame(game.id, { autoUpdate: on });

		if (!response.ok)
			new Notify({
				intent: 'danger',
				content: `Couldn't turn auto-update ${on ? 'on' : 'off'} for ${game.name}: ${await failure(response)}`,
			});

		onChanged?.();
	}

	async act(action, { confirm } = {}) {
		const { game, onChanged } = this.options;

		if (confirm && !(await Dialog.confirm(confirm))) return;

		const response = await gameAction(game.id, action);
		const doing = DOING[action] ?? (name => `${action} ${name}`);

		if (!response.ok)
			new Notify({ intent: 'danger', content: `Couldn't ${doing(game.name)}: ${await failure(response)}` });

		onChanged?.();
	}

	async watchOnTv(room) {
		const { game } = this.options;
		const response = await watchOnTv(game.id, room.id);

		new Notify(
			response.ok
				? { intent: 'success', content: `${room.name} is on the TV` }
				: { intent: 'danger', content: `Couldn't put ${room.name} on the TV: ${await failure(response)}` },
		);
	}

	// Each room going, with where to watch it: here, or on the TV. Redrawn only when the rooms change, so a poll never
	// replaces a button about to be pressed.
	showRooms(rooms = []) {
		const signature = JSON.stringify(rooms);

		if (signature === this.roomsSignature) return;

		this.roomsSignature = signature;
		this.rooms.elem.replaceChildren(
			...rooms.map(
				room =>
					new Elem({
						addClass: 'room',
						append: [
							new Elem({ tag: 'span', addClass: 'room-name', textContent: room.name, title: room.name }),
							new Elem({
								tag: 'span',
								addClass: 'muted',
								textContent: `${room.players} ${room.players === 1 ? 'player' : 'players'}`,
							}),
							room.watch?.startsWith('#') &&
								new Link({
									href: new URL(room.watch, this.lanUrl).href,
									target: '_blank',
									variant: 'button',
									icon: 'eye',
									textContent: 'Watch',
								}),
							room.watch?.startsWith('#') &&
								this.options.tv &&
								new Button({
									icon: 'tv',
									textContent: 'On the TV',
									tooltip: `Watch ${room.name} on the TV`,
									onPointerPress: () => this.watchOnTv(room),
								}),
						].filter(Boolean),
					}).elem,
			),
		);
	}

	// Live numbers change every poll; they're redrawn here alone, not the whole card under a pointer about to press it
	showReport(report) {
		this.showRooms(report?.rooms);
		this.metrics.elem.replaceChildren(
			...reportChips(report).map(
				chip =>
					new Elem({
						addClass: ['chip', chip.lead && 'lead', chip.quiet && 'quiet'].filter(Boolean),
						append: [
							new Elem({ tag: 'b', textContent: chip.value }),
							new Elem({ tag: 'span', textContent: chip.label }),
						],
					}).elem,
			),
		);
	}

	build() {
		const { game, exposure } = this.options;
		const state = gameState(game);
		const open = exposureState(game);
		const busy = state.key === 'busy';
		const on = game.unit.active || game.unit.state === 'auto-restart';
		// Its name on the LAN when dotfiles' lan-names gave it one, else this machine's address and its port
		const lanUrl = game.lanUrl ?? `http://${location.hostname}:${game.port}`;

		this.lanUrl = lanUrl;
		const lanLabel = game.lanUrl ? new URL(game.lanUrl).host : `:${game.port}`;

		this.elem.style.setProperty('--game-color', game.look.color);
		if (!on) this.addClass('off');

		const { about } = game;
		const openAbout = () => this.options.onAbout?.(game);

		if (about.cover) {
			new Button({
				appendTo: this,
				addClass: ['cover', about.cover.path === 'live' && 'live'].filter(Boolean),
				title: `About ${game.name}`,
				onPointerPress: openAbout,
				append: new Elem({ tag: 'img', src: about.cover.url, alt: about.cover.alt, attributes: { loading: 'lazy' } }),
			});
		}

		const body = new Elem({ appendTo: this, addClass: 'body' });

		new Component({
			appendTo: body,
			addClass: 'title',
			append: [
				new Elem({
					addClass: 'tile',
					append: [
						game.look.icon
							? new Elem({ tag: 'img', src: game.look.icon, alt: '' })
							: new Elem({ tag: 'span', textContent: [...game.name][0]?.toUpperCase() ?? '?' }),
						light(state.key),
					],
				}),
				new Elem({
					addClass: 'name',
					append: [
						new Elem({ tag: 'strong', textContent: game.name, title: game.name }),
						new Elem({ tag: 'span', textContent: state.label }),
					],
				}),
				game.unit.active && new Elem({ tag: 'a', href: lanUrl, target: '_blank', textContent: lanLabel }),
			].filter(Boolean),
		});

		if (about.blurb)
			new Elem({ appendTo: body, tag: 'p', addClass: 'blurb', textContent: about.blurb, title: about.blurb });

		this.metrics = new Elem({ appendTo: body, addClass: 'metrics' });
		this.rooms = new Elem({ appendTo: body, addClass: 'rooms' });
		this.showReport(game.report);

		// A player's card ends here: somewhere to play it, where it's shared while it's open to the internet, and what
		// it is. Running the games is the admin's.
		if (!this.options.admin) {
			new Component({
				appendTo: body,
				addClass: 'row',
				append: [
					game.unit.active &&
						new Link({ href: lanUrl, target: '_blank', variant: 'button', icon: 'play', textContent: 'Play' }),
					// Only while it really is open: a failing tunnel's address only says the game isn't open
					open.key === 'open' &&
						game.publicUrl &&
						new Elem({ tag: 'a', href: game.publicUrl, target: '_blank', textContent: game.publicUrl }),
					open.key === 'open' &&
						game.publicUrl &&
						new Button({
							icon: 'copy',
							variant: 'flat',
							tooltip: 'Copy the address to send',
							onPointerPress: () => copyAddress(game.publicUrl),
						}),
					(about.hasReadme || about.pictures > 0) &&
						new Button({ icon: 'book-open', variant: 'flat', textContent: 'Read about it', onPointerPress: openAbout }),
				].filter(Boolean),
			});

			return;
		}

		if (game.git) {
			const { branch, commit, age, subject, dirty, behind } = game.git;
			const notes = [
				behind > 0 && `${behind} new upstream`,
				dirty && 'has local changes',
				game.updateWaiting === 'players' && 'updates once no one is playing',
			].filter(Boolean);

			new Component({
				appendTo: body,
				addClass: ['row', 'muted'],
				textContent: `${branch} @ ${commit}, ${age}${notes.length > 0 ? ` · ${notes.join(' · ')}` : ''}`,
				title: subject,
			});
		}

		// The Claude session the last crash went to, while it's news
		if (game.crash && Date.now() - Date.parse(game.crash.at) < 24 * 60 * 60 * 1000) {
			const text = `Crashed ${ago(game.crash.at)}: ${game.crash.building ? 'told the paude session building it' : 'Claude is on it in paude'}`;

			new Component({
				appendTo: body,
				addClass: ['row', 'muted'],
				append: game.crash.url
					? new Elem({ tag: 'a', href: game.crash.url, target: '_blank', textContent: text })
					: new Elem({ tag: 'span', textContent: text }),
			});
		}

		// Updating, by hand or by itself. A game with nothing upstream (an arcade game hosted from the folder it's built
		// in) can still be rebuilt from what's there, but has nothing to update itself from.
		const hasUpstream = game.git?.behind != null;
		const behind = game.git?.behind ?? 0;
		let updateLabel = hasUpstream ? 'Update' : 'Rebuild';

		if (behind > 0) updateLabel = `Update · ${behind} new`;

		new Component({
			appendTo: body,
			addClass: 'row',
			append: [
				new Button({
					icon: 'download',
					textContent: updateLabel,
					variant: game.git?.behind > 0 ? undefined : 'flat',
					intent: game.git?.behind > 0 ? 'info' : undefined,
					tooltip: hasUpstream
						? 'Pull, install, build, and restart if it’s running'
						: 'Install, build, and restart if it’s running',
					disabled: busy,
					onPointerPress: () => this.act('update'),
				}),
				hasUpstream &&
					new Button({
						textContent: 'Auto-update',
						variant: 'chip',
						pressed: !!game.autoUpdate,
						tooltip: game.autoUpdate
							? 'Updates itself each night when something new has landed upstream, once no one is playing'
							: 'Turn on to have it update itself each night when something new has landed upstream',
						onPointerPress: () => this.setAutoUpdate(!game.autoUpdate),
					}),
				hasUpstream &&
					new Button({
						icon: 'cloud-arrow-down',
						variant: 'flat',
						tooltip: 'Check for updates now',
						disabled: busy,
						onPointerPress: () => this.act('check'),
					}),
			].filter(Boolean),
		});

		const exposeRow = new Component({ appendTo: body, addClass: 'row', append: [light(open.key)] });

		if (game.exposed && game.publicUrl) {
			new Elem({ appendTo: exposeRow, tag: 'a', href: game.publicUrl, target: '_blank', textContent: game.publicUrl });
			new Button({
				appendTo: exposeRow,
				icon: 'copy',
				variant: 'flat',
				tooltip: 'Copy the address',
				onPointerPress: () => copyAddress(game.publicUrl),
			});
		}

		new Elem({ appendTo: exposeRow, tag: 'span', addClass: 'muted', textContent: open.label });

		if (exposure.configured) {
			new Button({
				appendTo: exposeRow,
				variant: 'flat',
				size: 'small',
				disabled: busy,
				textContent: game.exposed ? 'Close' : 'Open to the internet',
				onPointerPress: () =>
					game.exposed
						? this.act('conceal')
						: this.act('expose', {
								confirm: {
									header: `Open ${game.name} to the internet?`,
									body: 'Anyone with its address can reach it until you close it.',
									confirmLabel: 'Open it',
									intent: 'warning',
								},
							}),
			});
		}

		const { operation } = game;

		if (operation && (operation.running || !operation.ok)) {
			if (operation.error)
				new Elem({
					appendTo: body,
					addClass: 'error',
					textContent: `${capitalize(operation.kind)} failed: ${operation.error}`,
				});

			if (operation.lines.length > 0) {
				const pre = new Elem({ appendTo: body, tag: 'pre', textContent: operation.lines.join('\n') });

				requestAnimationFrame(() => (pre.elem.scrollTop = pre.elem.scrollHeight));
			}
		} else if (operation?.ok && operation.endedAt) {
			new Elem({
				appendTo: body,
				addClass: 'muted',
				textContent: `${capitalize(operation.kind)}: done ${ago(operation.endedAt)}`,
			});
		}

		new Component({
			appendTo: body,
			addClass: 'row',
			append: [
				on
					? new Button({
							icon: 'power-off',
							textContent: 'Turn off',
							disabled: busy,
							// Asked first only when it would put someone out: players on it, or guests coming in from outside
							onPointerPress: () =>
								this.act('turnOff', {
									confirm: (game.report?.connections > 0 || game.exposed) && {
										header: `Turn ${game.name} off?`,
										body: [
											game.report?.connections > 0 &&
												`${game.report.connections} ${game.report.connections === 1 ? 'person has' : 'people have'} it open right now.`,
											game.exposed && "It's open to the internet, and closes with it.",
										]
											.filter(Boolean)
											.join(' '),
										confirmLabel: 'Turn it off',
										intent: 'warning',
									},
								}),
						})
					: new Button({
							icon: 'power-off',
							textContent: 'Turn on',
							intent: 'success',
							disabled: busy,
							onPointerPress: () => this.act('turnOn'),
						}),
				on &&
					new Button({
						icon: 'rotate-right',
						variant: 'flat',
						tooltip: 'Restart',
						disabled: busy,
						onPointerPress: () => this.act('restart'),
					}),
				// Offered only to a game with saves to clear; the confirm says where they go, which is also how it's undone
				game.databases?.length > 0 &&
					new Button({
						icon: 'eraser',
						variant: 'flat',
						tooltip: 'Reset: start over with no saves',
						intent: 'danger',
						disabled: busy,
						onPointerPress: () =>
							this.act('reset', {
								confirm: {
									header: `Reset ${game.name}?`,
									body: [
										'Its saved games and players are cleared. The save files are moved, not deleted, to ',
										new Code({ code: `~/.web-game-mother-hub-resets/${game.id}/` }),
										" on the hub's machine: move them back to undo it.",
									],
									confirmLabel: 'Reset',
									intent: 'danger',
								},
							}),
					}),
				(about.hasReadme || about.pictures > 0) &&
					new Button({ icon: 'book-open', variant: 'flat', tooltip: 'About', onPointerPress: openAbout }),
				new Button({
					icon: 'scroll',
					variant: 'flat',
					tooltip: 'Logs',
					onPointerPress: () => this.options.onLogs?.(game),
				}),
				new Button({
					icon: 'gear',
					variant: 'flat',
					tooltip: 'Settings',
					onPointerPress: () => this.options.onSettings?.(game),
				}),
			].filter(Boolean),
		});
	}
}
