# Mother Hub

One page for your web games: which are running, who's playing, and a switch to turn each on or off, update it, start it over, or open it to friends outside the house.

<p align="center"><a href="https://fatlard1993.github.io/web-game-mother-hub/"><img src="img/read-the-docs.svg" alt="Read the docs at fatlard1993.github.io/web-game-mother-hub" width="360"></a></p>

![The page: a card for each game with its picture, whether it's running, how many people are on it, its rooms with Watch and On the TV, and a Play button](img/home.png)

It's for someone with a few games made on [web-game-framework](https://fatlard1993.github.io/web-game-framework/) and a Linux machine to run them on. The games stay separate programs in their own folders. Mother Hub finds them, runs them, and gives everyone in the house one address to remember.

## What it does

### Shows what's on

Anyone at home opens the page and plays, with no login. Each card has the game's own name, color and picture, whether it's up, and how many people are there. Its rooms are listed as they go, to watch from your chair or put on the TV.

<img src="img/phone.png" alt="The same page on a phone, one card under another" width="300">

More in [Playing and watching](docs/playing.md).

### Runs them for you

Log in, and each card gets its switches: on and off, restart, update, start over with no saves, logs and settings. A game can update itself at night, once nobody is playing. An update that fails to build is taken back, and the game keeps running.

<img src="img/admin.png" alt="Stick Men Wars' card for the admin: two commits waiting on its Update button, Auto-update, Open to the internet, Turn off, and buttons to restart, reset, read about it, see its logs and change its settings" width="480">

More in [Running the games](docs/running.md).

### Lets friends in from outside

With a small server of your own on the internet, a VPS, one press gives a game a public address to send. Another takes it away. Only that game goes out, never the hub.

<img src="img/open.png" alt="Doodle Duel's card while it's open to the internet: a green light, its public address with a copy button, and Close" width="480">

**An open game has no password of its own.** [Who can do what](docs/internet.md) says what that means before you press it.

## Get it

It needs Linux with systemd, [Bun](https://bun.sh) and git, and your games in `~/Projects`, a folder each.

```sh
git clone https://github.com/fatlard1993/web-game-mother-hub.git
cd web-game-mother-hub
bun install
bun start    # http://localhost:8036
```

The first start prints a password, once. Open the page, press **Log in**, then **Add a game**.

That's enough to try it, on that machine alone. [Setting it up](docs/setup.md) has the rest: a password you choose, keeping it running, letting the house reach it, the TV, and the VPS.

## Learn more

Every page, also as a site at [fatlard1993.github.io/web-game-mother-hub](https://fatlard1993.github.io/web-game-mother-hub/):

- [Playing and watching](docs/playing.md): what's on a card, rooms, and the TV.
- [Running the games](docs/running.md): adding, updating, resetting, and what each switch does.
- [Who can do what, and opening a game to the internet](docs/internet.md): players, the admin, and guests from outside.
- [Setting it up](docs/setup.md): keeping it running, every setting, the TV, and the VPS.
- [What a game says of itself](docs/games.md): where a card's name, picture and numbers come from.
- [With paude](docs/paude.md): hosting the games Claude builds, and handing it the ones that crash.
- [Working on Mother Hub](docs/code.md): the code, the API, the tests, and how these docs are made.

## License

[MIT](LICENSE).
