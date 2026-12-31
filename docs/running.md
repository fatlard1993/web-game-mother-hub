# Running the games

This page covers what you can do once you've pressed **Log in** and given the password.

<img src="../img/admin.png" alt="Stick Men Wars' card for the admin, with two commits waiting on its Update button" width="480">

## Adding a game

A game is a folder in `~/Projects` with a `package.json` that has a `start` script. **Add a game** offers the folders that look like games, or takes a folder you type.

<img src="../img/add.png" alt="Add a game: Lantern Quest and Moon Game offered by name, and a box for a folder" width="560">

- Name the folder in lower case letters, digits, dots and dashes. The hub starts a game by its folder's name in that form, so `Moon_Game` wouldn't be found.
- Adding doesn't install, build or start anything. Press **Update** (or **Rebuild**) first if you haven't built the game yourself, then **Turn on**.
- A game already running as `bun-server@<folder>`, the systemd unit the hub uses, is listed without being added.

It keeps the port it has: the one it was given before, the one it's running on, or the one its `package.json` names. A game with none gets the first free one from 4100 to 4199.

## On and off

**Turn on** starts the game and has it start again after a reboot. **Turn off** stops it and keeps it off. It asks first when people are on the game or it's open to the internet. **Restart** and **Update** don't ask, so look at who's there.

The games don't need the hub to keep going. Stop the hub and they run on as they were.

## Updating

**Update** pulls the game's repository, installs, builds, and restarts the game if it was running. When new commits are waiting, the button says how many. The cloud beside it checks now.

- It only pulls forward (`git pull --ff-only`), so a folder with commits of its own that the upstream lacks isn't updated.
- It installs with `--frozen-lockfile` when there's a lockfile, so the lockfile is never rewritten.
- If the install or build fails, the pull is taken back and the running game is left alone. The card says what went wrong.

A game with nothing to pull from has **Rebuild** instead, which installs and builds what's there.

**Auto-update** does this at night, at 04:00 unless you [set another time](setup.md#every-setting).

- A game with people on it waits, and is tried again every hour.
- An update that fails isn't tried again until something newer is there.

## Starting a game over

The red eraser resets a game. It asks first, stops the game, moves its save files to `~/.web-game-mother-hub-resets/<game>/<time>/`, and starts it again if it was on.

Nothing is deleted. To undo a reset, turn the game off, move the files back, and turn it on.

Only a game with save files in its settings has the button. A save file that is a link to somewhere else is left where it is.

## Logs and settings

The scroll shows the last 300 lines the game wrote and, if it has ever been opened to the internet, its tunnel's last 50.

The gear changes three things:

- **Name.** Leave it empty to go back to the game's own.
- **Port.** A running game is restarted on the new one.
- **Save files**, one full path to a line. These are what a reset moves, so list only what you'd want moved.

**Forget**, in the same place, takes a game off the page and closes it to the internet. Its program is left as it is, on or off, and nothing in its folder is touched. The one exception is a game [paude hosted](paude.md#hosting-its-games), which is turned off too. A forgotten game stays off the page until you add it again.

## Pictures

In **About**, the book, any picture can be made the card's cover. If the hub's machine has Chrome or Chromium, the hub also takes a picture of a game each time it's started, restarted, updated or reset, and **Take a picture now** takes another.
