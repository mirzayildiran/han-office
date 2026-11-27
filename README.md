# Han

A cinematic three.js office where your AI coding agents live. Each agent sits at a desk and types while it works,
walks to the café when it is idle, and goes to sleep when its usage limit runs out — all driven by live status data.
Named after the old work *hans* of Istanbul; the view outside is a sunset over the Golden Horn.

![Han](docs/han.png)

> **Status: work in progress, paused.** The scene, characters, animations and the demo mode work.
> Live agent connectors and the command desk (chat, start/stop workers) are not in this repo yet.

## Run

```sh
npm install
npm run varlik:indir      # downloads the CC0 Poly Haven models, textures and HDRI
# Mixamo: download the files listed below into varlik/mixamo/
npm run varlik:donustur   # converts FBX to compressed GLB under public/varlik/
npm run dev
```

Mixamo files (FBX Binary, 30 fps). Characters *with skin*, T-pose, one per worker id
(e.g. `sef.fbx`, `ios.fbx`, `sol.fbx` …; we used Remy, James, Louise, Megan, Kate, Leonard, Adam, Jody).
Animations *without skin*: `yaziyor` Typing, `yazmaya-basla` Sit To Type, `otur` Stand To Sit, `kalk` Sit To Stand,
`oturuyor` Sitting Idle, `yuruyor` Walking (In Place), `kahve` Drinking, `kahve-oturarak` Sitting Drinking,
`uyuyor` Sleeping Idle, `bekliyor` Breathing Idle, `sevinc` Sitting Victory.

With no live data source the office runs in demo mode using `public/ornek-durum.json`.

## Status data

Han reads a JSON list of workers. Each worker has an `id`, `name`, `model`, a `state`
(`calisiyor` working, `bosta` idle, `mola` break, `uyuyor` asleep, `bitti` done, `hata` error) and a one-line `plain` status.
See `public/ornek-durum.json`.

## Assets

No 3D assets are committed. Poly Haven assets are CC0 and downloaded by script. Mixamo characters and animations
may be used in projects but not redistributed as files, so you download them with your own Adobe account.

## License

Code: MIT.

---

**TR** — Han, yapay zeka işçilerinin çalıştığı, mola verdiği ve limiti bitince uyuduğu canlı bir 3D ofis.
Proje şimdilik askıda; sahne ve demo modu çalışıyor, canlı bağlayıcılar ve komuta masası henüz bu depoda değil.
