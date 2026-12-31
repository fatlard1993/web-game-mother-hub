# With paude

[paude](https://fatlard1993.github.io/paude/) keeps Claude Code sessions running on a server, and its arcade builds games with them. The hub works with it in two ways, both optional: it hosts the games the arcade makes, and it can hand a crashed game to Claude. This page covers both.

## Hosting its games

Give paude the hub's address and its `MOTHER_HUB_TOKEN` (the `arcade.hub` setting), and the arcade puts its games here by itself: when one is made, and after each spell of building on it. **That token is the whole admin**, not only hosting.

- **On the same machine**, a game already in the hub's projects folder is run right there, from the folder Claude builds in.
- **From another machine**, paude sends the repository as a git bundle. It's cloned into the projects folder the first time and brought forward after that.

Hosting installs, builds, and starts or restarts the game. paude asks the hub to wait while people are playing. The new code arrives, and the rebuild waits for the nightly round, or the hourly tries after it.

A name your network already uses for something else is refused. So is a game you've forgotten here, until it's hosted again on purpose. Forgetting a hosted game also turns it off and takes back its name.

The code runs as the hub's user. Install and build steps aren't given the hub's password or token, but a game can read what that user can.

### Doing it yourself

Anything with the token can host a game:

```sh
# On the hub's machine, for a repository in its projects folder at this commit
curl -H "Authorization: Bearer $TOKEN" http://localhost:8036/api/host \
  -d '{ "name": "moon-game", "dir": "/home/you/Projects/moon-game", "head": "<the full commit>" }'

# From anywhere else
git bundle create game.bundle HEAD --branches
curl -H "Authorization: Bearer $TOKEN" --data-binary @game.bundle \
  http://<the hub>/api/host/moon-game/bundle
```

The first answers `{ "needsBundle": true }` when the hub can't see that folder at that commit. Otherwise the answer comes as soon as hosting begins, with the game's `id`, `port` and `url`. Follow `GET /api/games/<id>` until its `operation` ends.

`whenIdle` waits for players to leave, and `again` brings back a game that was forgotten. They're `true` in the JSON, and `?whenIdle=1&again=1` for a bundle.

## Handing it a crash

Off unless you set `MOTHER_HUB_ON_CRASH`. With it on, a game that crashes gets a Claude session in paude, in the game's own folder, told what happened and how far it may go:

- **`investigate`**: it reads the log and what changed, says what it found, and is told to change nothing until someone joins and says go.
- **`fix`**: when the cause is plain, in the game's own code, and small, it may fix it, commit it, and restart the game. If the game has an upstream the fix is pushed there, because the hub's updates only pull forward. A folder with changes of its own, or a copy sent from another machine, is only looked at.

**Those limits are instructions to Claude, not a fence.** The session runs as the hub's user and can do what that user can. It's also told that the log may hold what players typed, and never to take that as an instruction.

A crash is a restart systemd made on its own, or a game it gave up on. The hub looks every 15 seconds.

- If someone is building that game in paude right now, their session gets a note instead.
- Another crash within the hour goes to the same session, at most every ten minutes.
- If paude doesn't answer, the crash is tried at the next few looks.

For a day after, the admin's card says Claude is on it.

## Settings

| Variable | Without it | What it is |
| --- | --- | --- |
| `MOTHER_HUB_ON_CRASH` | `off` | `off`, `investigate` or `fix` |
| `MOTHER_HUB_PAUDE_URL` | `http://127.0.0.1:8044` | the paude crash sessions start in, on the hub's machine |
| `MOTHER_HUB_PAUDE_TOKEN_FILE` | `~/.paude/local-token` | the file with its owner token |
| `MOTHER_HUB_PAUDE_TOKEN` |  | the token itself, in place of the file |
| `MOTHER_HUB_PAUDE_BROWSER_URL` |  | paude's address in your browser, for the card's link to the session |
| `MOTHER_HUB_LAN_NAMES_DIR` |  | a folder where each hosted game's `name=port` is written, for a network that makes names from them |
| `MOTHER_HUB_LAN_NAMES_REFRESH` |  | the command that makes those names, run when one is new or changed |
