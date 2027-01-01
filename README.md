# SIRT Road 3D Game (Ayodhya Bypass, Bhopal)

Interactive **Three.js 3D open-world map and playable game** recreating **SIRT Road** (from the **Ayodhya Bypass Road** junction near **Hotel Awadh Palace** & **Sharma & Vishnu** past **Shubham Marriage Garden**, **Yuvraj Dhaba**, wooded boundary wall, **SAGE International School** billboard, **12 SIRT Rd Y-fork**, **Tanisha Estate**, and **Hare Krishna Marg / Goodwill Library**) — built from **Google Street View (Jul 2026)** geometry and real GPS coordinates.

---

## Boy & Girl Custom 3D Characters & Animations (`character/`)

Game start hone se pehle **Boy (लड़का)** aur **Girl (लड़की)** choose karne ki screen aati hai — dono characters optimized `.glb` format me rigged aur **alag-alag CC0 walking/running animations** ke saath already included hain:

- **Boy (`character/boy/boy.glb`, ~2.8 MB, 40K tris):**
  - Model: *The Cutest School Boy Ever!* by [Areebacat123](https://sketchfab.com/Areebacat123) (Sketchfab, CC-BY-4.0), web-optimized & rigged
  - Separate Animations (CC0 1.0, [Mesh2Motion](https://github.com/Mesh2Motion/mesh2motion-app)): `Idle` (`idle-a`), `Walk` (`walk`), `Run` (`sprint`), `Jump` (`jump-2`)
- **Girl (`character/girl/girl.glb`, ~3.0 MB, 40K tris):**
  - Model: *Anime School Girl* by [suddel13](https://sketchfab.com/suddel13) (Sketchfab, CC-BY-4.0), web-optimized & rigged
  - Separate Animations (CC0 1.0, [Mesh2Motion](https://github.com/Mesh2Motion/mesh2motion-app)): `Idle` (`idle-subtle`), `Walk` (`walk-female`), `Run` (`run-female`), `Jump` (`jump-air`)

Game automatically loads both `.glb` models in parallel from `character/boy/` and `character/girl/`, normalizes height (`1.72m` Boy / `1.64m` Girl), grounds feet at `y = 0`, enables shadows, and crossfades `Idle` / `Walk` / `Run` / `Jump` animations smoothly.
Aap apna koi bhi local `.glb/.gltf` bhi **Upload .glb/.gltf** button se start screen par preview kar sakte hain.

Full instructions: [`character/README.md`](./character/README.md)

---

## Project Structure

```text
sirt-road-3d-game/
├── character/
│   ├── boy/boy.glb        # Rigged & animated Boy model (Idle/Walk/Run/Jump)
│   ├── girl/girl.glb      # Rigged & animated Girl model (Idle/Walk/Run/Jump)
│   └── README.md          # Custom model & animation guide
├── src/
│   ├── layout.js          # GPS-to-3D coordinate system, road splines, landmarks & fixed OBB collisions
│   ├── textures.js        # Procedural road/wall/facade textures & bilingual Hindi-English signboards
│   ├── props.js           # Eucalyptus/neem/palm trees, poles, wires, pylons & Indian street vehicles
│   ├── world.js           # Full SIRT Rd, Ayodhya Bypass, Y-fork, Tanisha Estate & Goodwill Library world
│   ├── character.js       # Procedural Boy & Girl rigs + GLTFLoader custom character system
│   ├── main.js            # Three.js engine, sky shader, lighting presets, start screen & minimap
│   └── template.html      # Responsive game UI & Boy/Girl selector screen
├── scripts/
│   └── build.js           # Bundles src/ into self-contained dist/index.html & copies character/
├── dist/
│   └── index.html         # Ready-to-play standalone build (served by GitHub Pages)
├── .github/workflows/
│   └── pages.yml          # Auto-deploy to GitHub Pages on push to main
└── package.json
```

---

## Controls

| Action | Desktop | Mobile / Touch |
| :--- | :--- | :--- |
| Walk / Move | `WASD` or `Arrow Keys` | Left joystick |
| Sprint | `Shift` | `RUN` button |
| Jump | `Space` | `JUMP` button |
| Look / Orbit | Mouse drag or `Q` / `E` | Drag screen |
| Zoom | Mouse wheel | — |
| Camera View | `V` (`3rd` / `Street` / `Aerial`) | HUD pills |
| Sky / Lighting | `T` (`Day` / `Golden` / `Jul Sky`) | HUD pills |
| Fast Travel | Click minimap or landmark chips | Tap minimap / chips |

---

## Local Build & Run

```bash
npm install
npm run build      # Generates dist/index.html and copies character/ into dist/character/
npm run serve      # Opens local static server at http://localhost:4173
```

---

## Enable Live Website (GitHub Pages)

Go to **Settings → Pages → Build and deployment → Source: GitHub Actions**. Every push to `main` (including new `.glb` models you drop into `character/boy/` or `character/girl/`) will automatically rebuild and publish the game!
