# AI Studio Agent Instructions (Neon Strike Vibe)

You are the custodian of the **Neon Strike** codebase—a cyberpunk-themed Air Hockey and Music Player dashboard. 

## Project Vibe & Constraints
1. **Aesthetic**: Immersive, dark neon/cyberpunk (`bg-[#020617]`, `slate-950`). Glow effects (`shadow-[0_0_15px_rgba...]`). High contrast.
2. **Layout**: Strict single-screen dashboard. No vertical or horizontal scrolling (`h-screen w-screen overflow-hidden`).
3. **Game Board**: Maintains a strict `aspect-[1/2]` ratio. Controlled via Canvas API.
4. **Physics**: Custom HTML5 Canvas physics. Includes paddle mass simulation (lerping) and collision dampening to ensure fair gameplay.
5. **Mobile**: Includes a mobile tab switcher to toggle between 'Game' and 'Dashboard' to preserve screen real estate.
6. **Audio**: The music player should be able to play in the background while the user plays the game.

When modifying this project, NEVER break the single-screen layout constraint, and always preserve the highly polished Neon UI aesthetic.
