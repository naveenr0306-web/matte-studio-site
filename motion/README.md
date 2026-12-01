# Loader motion (Remotion)

Source for `public/media/loader.mp4` / `loader.webm`: the Matte M as a line drawing, drawn and erased while it turns in 3D.
The three parts of the ribbon sit at different depths, so the turn has real perspective and parallax.

Render: set up a Remotion project, copy these files into `src/`, then
`npx remotion render src/index.ts LineSpin out/loop.mp4 --codec=h264`
