# Route 73: Night Shift

A night-shift guard-booth inspection game. The repo contains two parts:

- **Unity project** (Unity `6000.5.2f1`): gameplay C# scripts in `Assets/_Route73/Scripts` (game state, anomaly manager, terminal OS, CCTV matrix, document scanner, fuse box minigame, environment controllers).
- **Web companion app** (React 19 + Vite + Tailwind 4, in `src/`): an architecture viewer and playable inspection simulator with code viewer, narrative scripts, CCTV, power grid and document scanner panels.

## Run the web app

Requires Node.js 20+.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build into dist/
npm run lint     # TypeScript type-check (tsc --noEmit)
```

No API key is required; the app makes no network calls.

## Open the Unity project

Open the repository root in Unity Hub with Unity 6000.5.2f1 (see `ProjectSettings/ProjectVersion.txt`). Unity will regenerate `Library/` and missing `.meta` files.

## Author

Created by [Manav Agarwal](https://github.com/manav193).
