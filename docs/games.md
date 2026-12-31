# What a game says of itself

The hub has no form for a game's description or picture. It reads them from the game, so they're written once and follow the game as it changes. This page is for someone making one.

A game made with web-game-framework's `new-game` has nearly all of this from the start.

## How to run it

A `webGame` entry in `package.json`:

```json
"webGame": { "title": "Moon Game", "portVia": "env", "database": "data/games.json" }
```

| Field      | What it says                                                           | Without it                   |
| ---------- | ---------------------------------------------------------------------- | ---------------------------- |
| `title`    | its name, if its page doesn't give one                                 | made from the package's name |
| `portVia`  | `env` for a game that reads `PORT`, `flag` for one that takes `--port` | `env`                        |
| `port`     | the port it uses                                                       | the hub gives it one         |
| `database` | its save file, or a list of them, from the game's folder or `~/`       | no **Reset**                 |
| `entry`    | its server's file, shown in its settings                               | `server.js`                  |

Whatever `entry` says, a game is started with its own `start` script, `bun run start`, in its folder. It needs one to be added at all. If it has a `build` script, updating runs that too.

A game with no `webGame` is guessed at. With a `server.js` and no `server/index.js` it's taken for a framework game, given `PORT`, and saving to `data/games.json`. Otherwise it's given `--port`, and its save file is read from its `db:clean` script or its server's code. Check the save files in its settings before you reset one of those.

## How it looks

From the web manifest its `client/index.html` links to, or else `client/manifest.json`:

- **`name`** is the card's title, unless you rename the game in the hub.
- **`theme_color`** is the card's color, written as hex, `rgb()` or `hsl()`.
- **`icons`**: the largest is the card's icon.

What the manifest lacks is taken from the page's `<title>`, `<meta name="theme-color">` and icon link. A game with no color anywhere gets one made from its folder's name, the same each time.

## What it is

From its `README.md`:

- The first paragraph of prose, of 40 characters or more, is the text on the card.
- The pictures it shows make the gallery, each captioned by its alt text.
- The cover is the first picture whose alt text starts with "Play", else the first that isn't called a logo, icon or banner. You can pick another in **About**.

Only pictures inside the game's folder count for the card and the gallery. Links to other files in the repository lose their link and keep their words. Anyone who can open the hub can read all of the README.

A game with no pictures in its README can still have a cover, if the hub's machine has Chrome to take one.

## How it's doing

The hub asks each game for `/.well-known/web-game`. Every game on web-game-framework answers it: how many are connected, the games going and the players in them, its memory, and its listed rooms. The framework's [Hosting a game](https://fatlard1993.github.io/web-game-framework/hosting/) shows the whole answer.

To add numbers of the game's own to its card, give its server a `status`:

```js
new Server({ ...options, status: server => [{ label: 'deepest dig', value: 42 }] });
```

A room's **Watch** opens the framework's watching page, `#/watch/<room>`. If yours is somewhere else, give the server its path as `watch`. If there isn't one, `watch: false` lists the rooms without the button.

A game that isn't on the framework needs none of this. Any answer on its port, short of a server error, counts as up. Before updating it at night the hub counts the connections open to its port, so people playing aren't interrupted.
