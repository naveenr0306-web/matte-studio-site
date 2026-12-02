# Loader motion (Remotion)

Source for `public/media/loader.mp4` / `loader.webm`.

`model.ts` is the Matte M rebuilt as a real 3D centre-line. The logo is a true isometric drawing
(edges at 30° and vertical), so each point's depth was worked out from those angles. Seen from the
isometric angle, the model lines up with the logo; `Spin3D.tsx` turns it around its vertical axis
with perspective while the line draws in and erases.

Render: set up a Remotion project, copy these files into `src/`, then
`npx remotion render src/index.ts Spin3D out/spin.mp4 --codec=h264`
