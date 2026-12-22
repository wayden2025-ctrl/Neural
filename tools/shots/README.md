# Lab pictures

The moving pictures on the lab cards are recordings of the labs' own 3D views, running the site's own code.
Record them again after changing a lab view:

1. `npm run dev`, and in a second terminal `node tools/shots/save.mjs` (needs ffmpeg).
2. Open `/tools/shots/index.html?go=all`, or `?go=cnn` for one. `?see=cnn&t=3` shows one frame.

Files land in `public/labs`.
