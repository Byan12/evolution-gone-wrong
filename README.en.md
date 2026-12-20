# Evolution Gone Wrong · 失控的进化

[简体中文](README.md) · **English**　|　[Play in your browser](https://11i.xyz/byan12/evolution-gone-wrong-2hme) · [Gameplay video](shots/life5.mp4) · [Evolution replay](shots/history5.mp4)

You start as a single cell. Six minutes later, will you recognize yourself?

**Evolution Gone Wrong** is a survival game for **1–6 players**. Hunt for nutrients, pick an organ each time you level up, and decide where it grows and which way it points. When the six-minute timer runs out, The First One arrives to put your creation to the test.

![Evolution Gone Wrong title screen](shots/en-landscape.jpg)

## Your first dive

1. **Hunt.** Swim toward nutrients and chase down fleeing prey. Your attacks fire automatically. Watch for red warning zones.
2. **Build.** Pick an evolution card and click a glowing socket or drag the organ into place. Try the recommended placement on your first run. Select the icons at the bottom to inspect your anatomy and active combinations.
3. **Team up.** Try Quick Play or join a public game from the Room Lobby. For a private game, create a room and share its code. Swim close to teammates to trigger resonance, exchange genes, and revive fallen allies.
4. **Look back.** The end screen replays your transformation from a single cell to your final species. Jump to any recorded stage or save a before-and-after image.

| Fit a new organ | Trigger Toxic Storm together |
| --- | --- |
| ![Organ placement](shots/install5.png) | ![Two players fighting together](shots/toxic5.png) |

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Swim | WASD or arrow keys | Drag on the left |
| Dash / burst | Space / Q | Skill buttons on the right |
| Rotate an organ before fitting | R | Rotate button |
| Team signals | Hold Tab | Signals button |

## Run locally

The game uses JavaScript, Canvas 2D, Web Audio, esbuild, and the iuiu SDK. The development environment uses Node.js 24 and pnpm 11.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the [development build](http://127.0.0.1:4190/) or [visual comparisons and test results](http://127.0.0.1:4190/focus.html). After editing the source, run `node build.js dev` in a second terminal and refresh the page.

| Command | Purpose |
| --- | --- |
| `pnpm test` | Run combat, anatomy, and co-op rule tests |
| `pnpm build` | Generate the deployable `dist/` directory |
| `pnpm preview` | Serve the [production preview](http://127.0.0.1:4191/) after building |

## Multiplayer and deployment

Development and production builds have separate room lists. Use the same build as your teammates. F2 opens the development tools. Development runs do not submit scores.

The public client settings in `iuiu.config.json` point to the live game. Multiplayer tests create real guest sessions and temporary rooms. For your own deployment, substitute your iuiu project settings and update the PWA manifest URL in the HTML. Keep account tokens, publishing tokens, and local credentials out of Git.

Voice and chat are disabled. The full CLI verification returns HTTP 403 at the voice check. Cloud saves and sandbox push notifications between friends were tested separately.

[Playtest report](V05_PROGRESS.md) · [Browser performance and lobby notes](BROWSER_PATCH.md) · [Earlier releases](HISTORY.md) (Chinese)
