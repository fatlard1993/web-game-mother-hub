# Setting it up

This page takes the hub from trying it to leaving it on: a password, the house, the TV, and the VPS. Each part after the first is optional.

It needs Linux with systemd, [Bun](https://bun.sh) and git. The games are run as systemd user units, so it doesn't work on a Mac or Windows.

## Trying it

```sh
git clone https://github.com/fatlard1993/web-game-mother-hub.git
cd web-game-mother-hub
bun install    # also builds the page
bun start      # http://localhost:8036
```

Without a password of yours it makes one, and prints it that one time.

The hub looks for games in `~/Projects`, and lists any already running as `bun-server@<folder>`. The first time it starts a game, it writes the systemd template they run as, `~/.config/systemd/user/bun-server@.service`, unless there is one.

## Keeping it running

Put your settings in a file only you can read, `~/.config/web-game-mother-hub.env`:

```sh
MOTHER_HUB_PASSWORD='something long'
```

Then give it to a service, from the hub's folder:

```sh
chmod 600 ~/.config/web-game-mother-hub.env
mkdir -p ~/.config/systemd/user/web-game-mother-hub.service.d
printf '[Service]\nEnvironmentFile=%%h/.config/web-game-mother-hub.env\n' \
  > ~/.config/systemd/user/web-game-mother-hub.service.d/env.conf
bunx vbc-service enable
loginctl enable-linger    # keeps it and the games on when nobody is logged in
```

`bunx vbc-service logs` follows what it prints, and `bunx vbc-service reload` restarts it, which a change to the settings needs.

To update the hub itself:

```sh
git pull
bun install    # rebuilds the page
bunx vbc-service reload
```

## Letting the house in

As it comes, the hub answers only its own machine. There are two ways to let the rest of the house in. Either way, everyone on your network can then see the games and play, and only the password runs them. [Who can do what](internet.md#without-a-password) has the details.

**Directly.** Set `MOTHER_HUB_HOST=0.0.0.0` and open `http://<the machine>:8036`. This is plain http, so the password crosses your network unencrypted when you log in.

**Behind a web server on the same machine**, which can add https. With [Caddy](https://caddyserver.com) and a name your network's DNS points at the machine:

```
hub.lan {
	tls internal
	reverse_proxy 127.0.0.1:8036
}
```

Browsers warn about `tls internal` until they're given Caddy's root certificate.

The hub answers to an address, `localhost`, a machine's bare name, and names kept for private networks, such as `.lan`, `.local`, `.home` and `.internal`. It refuses any other name with a 421, so it can't be served as `hub.example.com`. Don't forward a port to it from your router: it's meant to be a page for the house.

The games listen for themselves. One on web-game-framework answers your whole network on its own port.

### Names for the games

A card links to the hub's own address with the game's port. If your games have names on your network, list them in `~/.config/lan-names.urls`, a port and an address to a line, and the cards use those:

```
4100 http://moon-game.home
```

Use the folder's name, ending in `.home`. The hub checks these names before it opens a game to the internet, and with any other ending it takes the port for something else's and refuses.

## The TV

`MOTHER_HUB_TV` is a command that opens a page on a screen. Set it, and rooms get an **On the TV** button. `{url}` is the page's address, put at the end if you leave it out:

```sh
MOTHER_HUB_TV="systemd-run --user --scope --quiet env DISPLAY=:0 chromium --kiosk {url}"
```

That one is for a screen on the hub's own machine. A systemd service has no display, so it names one, and `systemd-run` keeps the browser open when the hub restarts. The command is split on spaces and isn't run by a shell, so quotes and `&&` don't work in it. Put anything longer in a script.

If the command fails within three seconds, the page says why.

## The VPS

Opening a game to the internet needs a server with a public address. The hub's machine reaches it over SSH, and a web server there faces the internet. You set it up once, and nothing on it changes as games open and close.

Each slot is a pair of ports on the VPS: a public one, and a private one the tunnel comes in on. This uses `games.example.com`, public ports from 8401 and private ones from 18401, for two slots. Choose your own numbers.

**1. A key for the tunnels**, made on the hub's machine:

```sh
ssh-keygen -t ed25519 -N '' -f ~/.ssh/mother-hub-tunnel
```

**2. Let that key make tunnels and do nothing else.** On the VPS, make a user for it, and put this in that user's `~/.ssh/authorized_keys`, all on one line, with a `permitlisten` for each slot:

```
restrict,port-forwarding,command="false",permitopen="127.0.0.1:1",permitlisten="127.0.0.1:18401",permitlisten="127.0.0.1:18402" ssh-ed25519 AAAA... mother-hub
```

Every part matters. `restrict` alone would still let the key run commands, which `command="false"` stops, and `port-forwarding` alone would let it reach other ports on the VPS, which `permitopen` stops by naming one with nothing on it.

**3. A web server.** With Caddy, one of these for each slot:

```
games.example.com:8401 {
	reverse_proxy 127.0.0.1:18401
	handle_errors {
		respond "This game isn't open right now." 503
	}
}
```

Open the public ports in the VPS's firewall, and 80 as well, which Caddy uses to get its certificate. Leave the private ones shut.

**4. Tell the hub**, in its settings:

```sh
MOTHER_HUB_VPS_HOST=tunnel@games.example.com
MOTHER_HUB_PUBLIC_HOST=games.example.com
MOTHER_HUB_PUBLIC_PORT_BASE=8400
MOTHER_HUB_TUNNEL_PORT_BASE=18400
```

The bases are one less than the first port: slot 1 is the base plus one. The hub offers eight slots, so make eight of each, or give it `--slots 2`: for the service, that's `bunx vbc-service enable -- --slots 2`.

**5. Tell each game its public name.** A game on web-game-framework refuses a public name it doesn't know, and its visitors would see an error 421. In the game's server:

```js
new Server({ ...options, serve: { hosts: ['games.example.com'] } });
```

A VPS known by its bare address doesn't need this step. Its Caddy does need to be 2.10 or later, with this in each block, to get a certificate browsers accept:

```
	tls {
		issuer acme {
			profile shortlived
		}
	}
```

Restart the hub, and each card has **Open to the internet**. Read [what that lets people do](internet.md#opening-a-game) before you press it. The first connection remembers the VPS's host key, and refuses if it ever changes.

If the hub itself runs on the VPS, set `MOTHER_HUB_VPS_HOST=local` and skip the key. The games are then passed straight to the private ports.

## Every setting

Each is an environment variable, a flag after `bun start`, or either. A flag wins. Write paths out in full: a `~` in these isn't expanded.

| Variable | Flag | Without it | What it is |
| --- | --- | --- | --- |
| `MOTHER_HUB_PASSWORD` | `--password` | made and printed once | the admin's password |
| `MOTHER_HUB_TOKEN` |  | none | the admin, for programs, as a bearer token |
| `MOTHER_HUB_PORT` | `--port`, `-p` | `8036` | the page's port |
| `MOTHER_HUB_HOST` | `--host` | `127.0.0.1` | the address it listens on |
|  | `--projects` | `~/Projects` | where the games' folders are |
|  | `--database`, `-d` | `~/.web-game-mother-hub.json` | the games and their settings |
| `MOTHER_HUB_UPDATE_AT` | `--update-at` | `04:00` | when Auto-update runs, by the machine's clock |
| `MOTHER_HUB_LAN_NAMES` | `--lan-names` | `~/.config/lan-names.urls` | the games' names on your network |
| `MOTHER_HUB_TV` | `--tv` | none | what opens a page on the TV |
| `MOTHER_HUB_VPS_HOST` | `--vps-host` | none | the VPS as `ssh` takes it, or `local` |
| `MOTHER_HUB_VPS_KEY` | `--vps-key` | `~/.ssh/mother-hub-tunnel` | the tunnels' key |
| `MOTHER_HUB_PUBLIC_HOST` | `--public-host` | none | the VPS as players type it |
| `MOTHER_HUB_PUBLIC_PORT_BASE` | `--public-port-base` | set it with the VPS | one less than the first public port |
| `MOTHER_HUB_TUNNEL_PORT_BASE` | `--tunnel-port-base` | set it with the VPS | one less than the first private port |
|  | `--slots` | `8` | how many games can have a public address |
| `CHROME` |  | found if installed | the browser that takes the games' pictures |

The settings for paude are on [its page](paude.md#settings).

A `bun-server@` template you already have decides where the games run from, so keep `--projects` the same as its folder.

## Its files

| Where | What |
| --- | --- |
| `~/.web-game-mother-hub.json` | the games, their settings, and the password as a hash |
| `~/.web-game-mother-hub-resets/` | saves that resets moved aside |
| `~/.web-game-mother-hub-shots/` | the pictures it takes |
| `~/.config/systemd/user/` | the games' template, a `port.conf` for games given a port, and a unit for each tunnel |

The first three move with `--database`: the folders are kept beside it.
