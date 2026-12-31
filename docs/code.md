# Working on Mother Hub

This page covers the code: running it while you change it, where things are, the API, the tests, and how these docs and their pictures are made.

It's built with [Bun](https://bun.sh) on [@vanilla-bean/components](https://fatlard1993.github.io/vanilla-bean-components/).

## Running it from the code

**The hub works on the real thing.** Started plainly, it uses your own systemd units, `~/Projects` and saves. `--database` gives it a list of its own, but not machinery of its own: its buttons still start, stop and reset the games on this machine. To look at the page with nothing at stake, use the tests, or a stage like the one the [pictures](#the-pictures) are taken on.

```sh
bun run dev     # rebuilds as you edit; type b to rebuild now, stop to end it
bun test
bun run lint
bun run format
```

`bun install` builds the page and sets up a pre-push hook that runs lint and the tests.

## Where things are

```
server/
  index.js      Entry: settings, and everything below wired together
  router.js     The API, and which of it needs the admin
  roles.js      What a player sees of a game and of the hub
  auth.js       The password, the session cookie and the token
  hub.js        What the hub does: list, start, update, reset, open, host
  units.js      systemd: the games' units, their ports, and their logs
  detect.js     How a game runs, from its package.json or a guess
  look.js       A game's name, color and icon, from its manifest or page
  docs.js       A game's README and the pictures in it
  shots.js      Pictures of the games, taken with Chrome
  tunnel.js     One open game's way out, run as a unit of its own
  relay.js      The same for a hub on the VPS itself, without ssh
  tv.js         Rooms put on the TV
  crashes.js    Watches for crashes and briefs Claude
  paude.js      The few calls of paude's API that takes
  run.js        Runs a command, with the hub's secrets kept from a game's own scripts
  within.js     Keeps the files a game names inside its folder

client/
  Hub.js        The page: asks for the games and keeps their cards
  GameCard.js   A card, for a player and for the admin
  gameState.js  A game's state, and its numbers, in words
  About.js      A game's gallery and README
  dialogs.js    Log in, add a game, settings, logs
  Markdown.js   Renders a game's README; safeUrl.js keeps its links harmless

scripts/
  screenshots.js  Takes the pictures in img/, of the games in screenshotScene.js
  buildSite.js    Builds README.md and docs/ into the site

site/             The docs site: its shell, its page script, and which pages it has
```

`bun run deploy` rebuilds the page and restarts a hub that runs as `bun-server@web-game-mother-hub`, which is how [dotfiles](https://github.com/fatlard1993/dotfiles) sets up the author's. There, the number of slots and the two port bases are written in more than one place, the hub's settings, the VPS's Caddy sites and the tunnel key's allowed ports, and all of them have to agree.

What the hub does outside its database goes through `units`, `run` and `probe`, so the tests hand it stand-ins.

## The API

JSON in and out. The admin is the session cookie or `Authorization: Bearer <MOTHER_HUB_TOKEN>`.

**Anyone:**

| Method | Path | What it does |
| --- | --- | --- |
| `GET` | `/api/session` | whether this is the admin |
| `POST` | `/api/session` | logs in with `{ password }` |
| `DELETE` | `/api/session` | logs out this browser |
| `GET` | `/api/hub` | whether games can be opened, and whether there's a TV |
| `GET` | `/api/games`, `/api/games/:id` | the games as a player sees them; the admin gets all of each |
| `GET` | `/api/games/:id/icon`, `/media/:index`, `/shot` | its icon, a README picture, the hub's own picture |
| `GET` | `/api/games/:id/docs` | its README and list of pictures |
| `POST` | `/api/games/:id/tv` | puts `{ room }` on the TV |

**The admin**; anyone else gets a 401:

| Method | Path | What it does |
| --- | --- | --- |
| `GET` | `/api/candidates` | folders that look like games |
| `POST` | `/api/games` | adds `{ dir }` |
| `PATCH` | `/api/games/:id` | changes `name`, `port`, `databases`, `cover` or `autoUpdate` |
| `DELETE` | `/api/games/:id` | forgets it |
| `POST` | `/api/games/:id/:action` | `turnOn`, `turnOff`, `restart`, `update`, `check`, `reset`, `expose` or `conceal` |
| `POST` | `/api/games/:id/shot` | takes a picture now |
| `GET` | `/api/games/:id/logs` | its log, `?lines=` up to 2000 |
| `POST` | `/api/exposure/off` | closes every game to the internet |
| `POST` | `/api/host`, `/api/host/:name/bundle` | [hosts a game](paude.md#doing-it-yourself) |

An action answers 202 as soon as it begins, and the game's `operation` says how it goes. A game does one at a time; a second gets a 409.

## The docs

The README is the front page and `docs/` the rest, a page to an area. Both are also the site at [fatlard1993.github.io/web-game-mother-hub](https://fatlard1993.github.io/web-game-mother-hub/). A change to what the hub does changes its page in the same commit, and its picture when it shows. Who can do what, most of all, has to stay true.

`bun run build:site` builds the site into `site/build`, and `.github/workflows/site.yml` publishes it on each push that changes the docs. The pages follow the README's Learn more list, so a new one goes there. Link between them by their `.md` paths. A link to a page, section or picture that isn't there fails the build, and the tests run one.

### The pictures

`bun run screenshots` retakes every picture; `bun run screenshots home open` only those named. It needs Chrome, or `CHROME` set to where one is, and the network, to fetch the public games it shows.

They come from a real hub that can't touch anything real. Its home, projects and database are a temporary folder. The only commands it can find are git and stand-ins for `systemctl`, `ssh` and the rest, which answer and do nothing. The players, rooms and public address are made up. A picture that would show this computer's name, user or address fails instead of being saved.
