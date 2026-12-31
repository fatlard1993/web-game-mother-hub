# Who can do what, and opening a game to the internet

Three kinds of people reach the hub or its games. This page says what each can do, then what opening a game does and how to close it.

|  | Can reach | Can |
| --- | --- | --- |
| **Anyone who can open the hub's page** | the hub and the games | play, watch, use the TV, read about the games |
| **The admin**, who has the password | the same | run everything, and in effect run code on the hub's machine |
| **A guest from the internet** | an open game, and only that | whatever the game lets anyone do |

## Without a password

Anyone who can open the hub's page can see, for every game:

- its name, port, home address and state, when it started, and what is being done to it
- how many people are on it, its listed rooms by name, and its numbers
- its pictures and its whole README, so don't keep anything private in one
- its public address, while it's open to the internet

They can also put a listed room on the TV. That can only be the game's own watching screen, never another page.

They can't see a game's folder, save files, commits, logs, or what a command printed. They can't change anything. The server refuses those requests; the page isn't only hiding the buttons.

Who can open the page is up to you. As it comes, only the hub's own machine can. [Letting the house in](setup.md#letting-the-house-in) opens it to everyone on your network, guests on your Wi-Fi included.

## With the password

The password allows everything on [Running the games](running.md) and everything below. **Treat it like a login to the machine.** Whoever has it can:

- run any code they can get into the projects folder, as the hub's user, since updating a game runs its install and build scripts
- name any file that user can move as a save file, and have a reset move it

A login lasts 30 days on that browser. **Log out** ends it there only. Changing the password logs out every device.

Wrong guesses are slowed: each one from the same address waits longer than the last, up to ten seconds, until fifteen minutes pass without one.

`MOTHER_HUB_TOKEN`, if you set it, is the same as the password, for programs. It has no end date. Keep it as close.

## Opening a game

**Open to the internet** is on each card once a [VPS is set up](setup.md#the-vps).

<img src="../img/ask.png" alt="The question before opening: Anyone with its address can reach it until you close it. Cancel, or Open it" width="420">

The hub's machine then makes an SSH tunnel out to your VPS, and the VPS passes visitors through it to the game. Your router needs no open port, and the address shows the VPS, not your home.

<img src="../img/open.png" alt="Doodle Duel open to the internet, with its public address, a copy button, and Close" width="480">

A game keeps the same public address each time it's opened.

### What a guest can do

**Everything the game lets anyone do.** The hub puts no password in front of an open game, and the address is not a secret: it can be passed on, and strangers scan for open ports. On web-game-framework, a visitor can see every listed game, join it, watch it, make more, and delete them unless the game was written to stop that. They can also read the numbers the game reports, its rooms' names among them.

So open a game for the evening, and close it after.

### What a guest can't do

They can't reach the hub, your other games, or anything else at home through the tunnel. It leads to that one game's port. The hub refuses to open its own port, or one your network's names give to something else.

That holds as far as the game does. A game is a program running as your user, so a hole in the game is a hole into what that user can reach.

### When it says something else

| The card says            | Which means                                                |
| ------------------------ | ---------------------------------------------------------- |
| **Only in the house**    | closed                                                     |
| **Reaching the VPS…**    | the tunnel is being made                                   |
| **Open to the internet** | the game and its tunnel are both on                        |
| **Open once it is on**   | marked as open, with the game off                          |
| **Can't reach the VPS**  | the tunnel keeps failing, and the game's logs end with why |

**Open to the internet** means the tunnel is running. The hub doesn't check the address from outside, so try it from a phone off your Wi-Fi the first time.

## Closing it

**Close** on the card, or **Close everything to the internet** at the top of the page. Guests are cut off at once.

**A game stays open until you do that.** In particular:

- Turning a game off cuts guests off, but turning it on opens it again.
- Updating, restarting or resetting a game leaves it open.
- After a reboot, an open game is open again.
- Stopping the hub closes nothing. The tunnels run without it.

If you can't get to the page, this closes every tunnel from the hub's machine until the next reboot, or until a game is turned on or opened again:

```sh
systemctl --user stop 'mother-hub-tunnel-*'
```

## How many at once

A game takes one of eight slots the first time it's opened (`--slots` changes the number) and **keeps it after it's closed**, which is why its address stays the same. When every slot is taken, another game can't be opened until you **Forget** one that has a slot. Closing one isn't enough, whatever the message says. A game you forget can be added back, and may get a different address.
