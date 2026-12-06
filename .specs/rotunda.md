# VYORA — 3D Rotunda Landing Specification (`rotunda.md`)

> **Route:** `/` (Public Landing Showcase)  
> **Lazy-Loaded Module:** `src/features/rotunda/RotundaExperience.tsx`  
> **Purpose:** High-impact, scroll-choreographed 3D cylindrical showcase that introduces VYORA and leads visitors into `/auth` and `/app`.

---

## 1. Visual & Brand Direction
- **Default Palette (VYORA Brand):** Deep midnight navy void (`#070913`), reflective obsidian floor, overhead volumetric-style spotlight in electric purple (`#8B5CF6`) and cyan (`#06B6D4`) rim accents.
- **Optional Reference Toggle:** To match the warm amber spotlight from the reference video, swap the spotlight/pointlight hexes to `#F5C98B` / `#FFCF96` and floor tint to `#2A2117`.
- **Silhouette Figure:** Matte-black (`#050507`, `roughness: 1`) low-poly figure standing at `(0, 0, 0.8)` facing the front wall (`-Z`). Start with a clean procedural capsule/sphere placeholder, then swap for a Draco-compressed GLB (< 50 KB) if desired.

---

## 2. 3-Stage Scroll Choreography
Driven by `@react-three/drei` `<ScrollControls pages={6} damping={0.18}>` where `p = scroll.offset` (`0.0 -> 1.0`):

| Stage | Progress (`p`) | Camera & Scene Behavior |
|---|---|---|
| **1. Shaft Fall & Roll** | `0.00 -> 0.55` | Camera starts high on the central Y-axis looking straight down (`-Y`) at the glowing circular floor. As `p` increases, `camera.position.y` drops rapidly, the cylinder spins around `Y`, and FOV dynamically widens (`52° -> 72° -> 52°`) at peak velocity. |
| **2. Landing Behind Figure** | `0.55 -> 0.72` | Camera eases to eye level (`y: 2.1, z: 4.4`) behind the silhouetted figure while `lookAt` pitches smoothly from `(0, 0, 0)` up to `(0, 2.8, -RADIUS)`. |
| **3. Pull-Off & Browse** | `0.72 -> 1.00` (+ click/keys) | Clicking any screen or pressing `ArrowLeft` / `ArrowRight` rotates the cylinder along the **shortest angular path** to center that column, pulls the active tile radially inward (`+3.6` units along local `+Z`), scales it up (`1.18x`), and updates the bottom-left HUD overlay. `Escape` returns the tile to the wall. |

---

## 3. Geometry & Performance Architecture (180 Screens)
- **Cylinder Dimensions:** `RADIUS = 12`, `COLS = 18`, `ROWS = 10` (180 total slots), `TILE_H = 2.0`, `ROW_GAP = 0.28`, `BASE_Y = 1.6`.
- **Concave Tile Geometry:** Never use `CylinderGeometry` with `BackSide` (it mirrors UVs horizontally). Always bend a `PlaneGeometry(TILE_W, TILE_H, 12, 1)` inward in `createCurvedTile.ts` so text and UI previews render left-to-right.
- **Two-Tier Rendering Split (CRITICAL):**
  - **Wall Tier (180 slots):** Never mount 180 `<video>` elements or 180 individual high-res textures. Pack thumbnails into **2–4 WebP Texture Atlases** (`2048x2048`) and sample per-tile UV offsets.
  - **Hero Tier (1 active lifted screen):** Only the currently detached screen mounts a high-resolution image or `<video>` `VideoTexture`. When the user flips to another screen, dispose/detach the previous high-res texture and return the tile to its atlas slot.
- **Shortest-Path Wrap-Around Rotation:** When jumping between column `17` and column `0`, compute the shortest angular delta via `Math.atan2(Math.sin(target - current), Math.cos(target - current))` so the cylinder never spins 340° backward.

---

## 4. HUD Overlay & Navigation
- **Top Bar (Floating, translucent):** VYORA geometric "V" logo on the left; `Sign In` (`/auth`) and `Open Workspace` (`/app`) CTAs on the right.
- **Bottom-Left Active Card:** Appears when a screen is lifted off the wall, displaying `title`, `subtitle`, and keyboard hint (`← / → to flip · Esc to close`).
- **Scroll Prompt:** Subtle bottom-center indicator during `p < 0.08` ("Scroll to enter") that fades out once scrolling begins.

---

## 5. Mobile, Cross-Browser & Accessibility Fallbacks
- **WebGL-First Default:** The 3D Rotunda is the default experience on `/` whenever WebGL (`webgl2` or `webgl`) is available.
- **DPR & Viewport:** `<Canvas dpr={[1, 1.5]}>` inside an `h-[100dvh] w-full` container so desktop and mobile Safari viewports never collapse or clip.
- **Low-Power Floor Fallback:** On touch devices, mobile viewports, or Safari, replace `MeshReflectorMaterial` with a lightweight `meshStandardMaterial` floor to avoid multi-pass blank-outs and maintain 60 FPS.
- **Reduced Motion (`prefers-reduced-motion: reduce`):** Do **not** hide or bypass the 3D Rotunda; gently dampen extreme motion inside the 3D scene (disable the `52° -> 72°` FOV warp and reduce shaft spin speed) while keeping full scroll/click/keyboard navigation intact.
- **2D Carousel Fallback & Manual Toggle:** Automatically render the accessible 2D `Workspace Highlights` carousel only when WebGL is unsupported or a runtime WebGL error / unrecovered `webglcontextlost` occurs. Provide a lightweight manual `2D View` / `3D View` toggle in the top navigation bar whenever WebGL is supported.

---

## 6. Target File Structure
```text
src/features/rotunda/
├── RotundaExperience.tsx   # Default export (React.lazy target), Canvas, HUD, WebGL fallback & 2D toggle
├── RotundaScene.tsx        # 3-stage camera rig, lighting, reflective/lightweight floor, silhouette
├── ScreenWall.tsx          # 180 curved slots, atlas UV shader, active lift-off & dim animation
├── createCurvedTile.ts     # Pure concave PlaneGeometry builder (unit-testable)
├── rotundaData.ts          # 180 slot metadata + VYORA showcase items + atlas UV coordinates
├── rotundaTextures.ts      # Two-tier 2048x2048 wall atlases + single Hero CanvasTexture builder
└── webglSupport.ts         # WebGL capability detection & touch/Safari floor environment helpers
```