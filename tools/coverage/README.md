# Vice District authored coverage

Use Node.js 24.22.3 and run from the repository root:

```sh
npm ci --prefix tools/coverage --ignore-scripts --no-audit --no-fund
npm run --prefix tools/coverage coverage -- "$PWD/coverage.json"
```

This report-only command covers all eight authored TypeScript app modules (including
the entrypoint), with unloaded code counted as zero. Styling, shaders inside strings,
and vendor code are not measured. It runs the existing movement and collision tests
plus deterministic entrypoint, camera, audio, HUD, world and model checks.
The entrypoint uses the existing development seam and graphics, DOM, and audio stand-ins.
It does not exercise a real browser or GPU and does not replace the existing build,
browser, or rendering tests. It does not change build, deployment, or merge gates.
