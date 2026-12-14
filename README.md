# Chobe River Flight

[Play Chobe River Flight](https://alastair-scott.github.io/chobe-game-lodge-flight/) in a WebGL 2 browser. The production build includes the scene, terrain and synthesised audio in one offline file. Click or tap to start.

| Action | Keyboard | Pointer or touch |
| --- | --- | --- |
| Turn | A / D or ← / → | Drag sideways |
| Climb or dive | W / S or ↑ / ↓ | Drag vertically |
| Flap faster | Space | Second finger |
| Slow down | Shift | |
| Pause | Esc or P | Pause button |

The roller glides automatically. It gains clearance over trees and buildings, and turns back near the edges. **Return to lodge** resets the flight path while keeping the current light and animal positions. Each day lasts eight minutes of flying time. Losing focus pauses the flight and audio.

## Development

Use Node 24 and pnpm 11. Run `pnpm install` and `pnpm dev` for local development, or `pnpm build` to check the TypeScript and generate the offline file at `dist/index.html`. Every push to `main` builds the game and publishes it to GitHub Pages.

The models are built from coloured geometry in Three.js. Web Audio synthesises the original 12/8 score, bird whistles and animal calls. No remote assets or services are needed during play.

## Geography and credits

The origin is [Chobe Game Lodge](https://www.openstreetmap.org/node/547030282) at 17.8407483° S, 25.0764215° E. The [operator's site plan](https://silverless-media-desertdelta.s3.eu-west-2.amazonaws.com/wp-content/uploads/2019/05/25134840/Chobe-Game-Lodge-Layout.jpg) guided the placements of the room wings, pool, boat station and boardwalk.

- Shorelines in `src/survey.ts` are derived from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). Ways 600355018, 611787096, 617925748 and 611787101 were sampled at 30 m eastward intervals close to the lodge. The derived shoreline data is available under the same licence.
- Elevations come from [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), [Skadi tile S18E025](https://s3.amazonaws.com/elevation-tiles-prod/skadi/S18/S18E025.hgt.gz). The game uses the median of a 3 × 3 neighbourhood at each 60 m grid point.
- East runs down the negative Z axis. The river is compressed across its width to keep both banks visible. The land rises from stylised beaches to the sampled terrain. The lodge terrace is levelled, the buildings and wildlife are interpretive and sunset faces the opening camera for composition. This is an artistic map for flight.
