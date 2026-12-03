# Han

A live, procedural isometric 3D office and full local **Control Tower (Kontrol Kulesi)** for your AI coding agents.

Each agent sits at its room desk and types while working, switches to a live terminal screen when running tests, walks down the corridor to the break room when idle, heads out to **Shabby** (waffles) or **Starbucks** (coffee) when its 5-hour quota runs low, and sleeps in the **Haydarpaşa dorm** when its weekly quota runs out — surrounded by a procedural city with day/night sun cycles, seasons, traffic, pedestrians, birds, and live weather.

Everything in the 3D scene is drawn procedurally in code with Three.js r128 (loaded with Subresource Integrity) — **no 3D model files, no build step, and zero npm dependencies**.

![Han isometric office](docs/han-ofis.png)

![Workers page](docs/han-isciler.png)

*Screenshots from demo mode (`npm run demo`) with sample data.*

## Features

- **Isometric 3D Office (`komuta/ofis.html`)**: Procedural rooms (Chief, iOS, Server, Content & Docs, Review, Firebase, Break Room, Study Room), outdoor cafes & dorm, live Open-Meteo weather (rain, snow, clouds for your configured city), day/night cycle for your timezone, and hysteresis-stabilized walking (`ofis-yuru.js`) so agents don't flicker between desk and break room.
- **Control Tower Pages (collapsible sidebar)**:
  - `ofis.html` — Live 3D isometric office
  - `isciler.html` — Live worker roster, room filter, and worker inspector
  - `bitenler.html` — Delivery feed with daily throughput bars and search
  - `limitler.html` — Provider quota gauges (Claude, Codex, AGY/Gemini, Copilot) + local Mac CPU/RAM/thermal telemetry
  - `karne.html` — Model scorecard and Wilson-scored task router ("which task goes to which model?")
  - `yol.html` — Phase & step roadmap matched live against active workers
  - `komuta.html` — Local command cockpit: multi-session streaming Claude Code chat (with PNG/JPG/WebP/PDF attachments), worker launch/stop, acceptance & sandboxed merge checks, GLM queue, SQL proof/migration previews, and push/deploy gates
- **Live Collector (`toplayici/`)**: Polls local processes, Claude Code transcripts, background commands, `xcodebuild`, Codex CLI/Desktop, GLM, Gemini/AGY families, Copilot, CodexBar quotas, and macOS hardware stats every 5 seconds — with instant wakeups via Claude Code hooks.
- **Native macOS App (`uygulama/han/`)**: Borderless, notch-aware fullscreen `WKWebView` app (`Han.app`) that automatically fetches a one-time login link from the local bridge.

## Quick Start (Demo Mode)

No dependencies or build step required. Run the built-in zero-dependency preview server (or any static server):

```sh
npm run demo
# or:
python3 -m http.server 8765
```

Then open `http://127.0.0.1:8765/ofis.html` (or `http://127.0.0.1:8765/komuta/ofis.html` with `python3 -m http.server`). When no live `durum.js` exists, all pages automatically load sample data from `komuta/ornek-durum.json` (you can also force demo mode at any time with `?demo=1`).

## Full Live Setup (macOS)

Requires **Node.js 20+** and **Python 3** (standard library only). Optional: **Xcode Command Line Tools** (`swiftc`, to build `Han.app`), **CodexBar** (for live usage quotas), and **Claude Code** / **Codex CLI** / **AGY CLI**.

### One-command install

```sh
bash scripts/kur.sh
```

What `scripts/kur.sh` does:
1. Creates `han.config.json` from `han.config.example.json` (if not present).
2. Creates secure (`0700`) office data and config directories.
3. Installs and loads two macOS `launchd` agents (`<etiketOnEki>.komuta` and `<etiketOnEki>.toplayici`).
4. Compiles `~/Applications/Han.app` with your detected `node` path and repo path embedded in `Info.plist`.
5. Prints the Claude Code hook snippet and login URL command.

Flags: `--no-launchd` (skip LaunchAgents), `--no-app` (skip `Han.app` build).

To uninstall LaunchAgents and `~/Applications/Han.app` (without deleting your config or history):

```sh
bash scripts/kaldir.sh
```

### Generate a login URL manually

The command bridge binds strictly to `127.0.0.1:8766` and uses short-lived (2-minute) one-time login links that exchange for a 12-hour `sessionStorage` token (`X-Komuta-Oturum`):

```sh
npm run login
# equivalent:
node komuta/komuta.js --giris
```

### Claude Code instant-update hook

To make Claude Code sessions flip between active and idle immediately (without waiting for transcript timestamps), add the snippet from `scripts/ornek-claude-hooks.json` (replacing `__HAN_ROOT__` with your repo path) into `~/.claude/settings.json`:

```json
{
  "hooks": {
    "UserPromptSubmit": [
      { "matcher": "", "hooks": [{ "type": "command", "command": "/path/to/han-office/komuta/han-olay.sh basla" }] }
    ],
    "Stop": [
      { "matcher": "", "hooks": [{ "type": "command", "command": "/path/to/han-office/komuta/han-olay.sh dur" }] }
    ]
  }
}
```

## Configuration (`han.config.json`)

Copy `han.config.example.json` to `han.config.json` (git-ignored) and adjust it to your environment:

| Key | Purpose |
| --- | --- |
| `projeAdi` | Display name shown in Roadmap and Scorecard pages |
| `ofisDizini` | Runtime data directory for `durum.js`, `karne.js`, `yol.js`, chat logs (default `~/.han-office`) |
| `configDizini` | Auth/login code directory with `0700` permissions (default `~/.config/han-office`) |
| `isciDizini` | Worker briefs, reports (`kabul.txt`, `son.md`), and `glm-kuyruk/` |
| `projeler.ana` | Main project Git repository path |
| `projeler.dagitim` | Clean deployment clone path (used by Komuta's deploy gate) |
| `projeler.ek` | Additional project paths scanned by the live collector |
| `projeler.worktreeOnek` | Prefix for worker worktrees next to `projeler.ana` (default `han-worker-`) |
| `canli.saglikUrl` | Health check URL verified after deploy |
| `yolHaritasi` | Path to your roadmap JSON file compiled into `yol.js` |
| `karne.dersler`, `karne.kayit` | Paths to scorecard markdown & TSV logs |
| `sunucu.host`, `sunucu.port` | Bridge bind address (default `127.0.0.1:8766`) |
| `limit.codexbarYolu` | Path to `codexbar` binary (default `/opt/homebrew/bin/codexbar`) |
| `saatDilimi` | IANA timezone for clocks, day/night sun, seasons, and weather (default `Europe/Istanbul`) |
| `havaDurumu` | `{ sehir, enlem, boylam }` for live Open-Meteo weather in the 3D scene |
| `ozetleyici` | Enable/disable optional Claude Haiku plain-language task summarizer |
| `modeller` | Model IDs for Claude, Codex (`basit`/`orta`/`ust`), and GLM |
| `isciler` | Worker roster (`id`, `ad`, `model`, `oda`, `havuz`, `gorev`) |
| `oturumlar` | Default chat sessions created on first launch |
| `launchd.etiketOnEki` | Prefix for macOS LaunchAgent labels (default `com.han-office`) |

## Supported Agents

- **Claude Code**: Detected via running processes + `~/.claude/projects/*.jsonl` transcripts + active background commands + `xcodebuild` simulator runs + instant `UserPromptSubmit`/`Stop` hooks.
- **Codex CLI & ChatGPT Codex Desktop**: Detected via `codex exec` / `codex-isci.sh` processes and `~/.codex/sessions/*.jsonl`.
- **Gemini / AGY**: Detected per model family (`neon`, `hydrogen`, etc.) from running `agy` CLI processes.
- **GLM**: Detected from `codex exec` runs using your configured GLM model, with built-in 2-slot queue management in Komuta.
- **GitHub Copilot**: Detected from review script runs (`scripts/copilot-oku.sh`); sits in the study room when idle.

## Status JSON Format

The live collector writes `durum.js` (`window.OFIS = ...; window.LIMIT = ...; window.BITEN = ...; window.SISTEM = ...;`) as plain data parsed without `eval`. In demo mode, `komuta/ornek-durum.json` holds the same structure:

- `OFIS.workers[]`: `{ id, name, model, state, oda, task, plain, since, dal }` where `state` is `calisiyor`, `test`, `bekliyor`, or `yurtta`.
- `LIMIT`: `{ claude, codex, agy, copilot }` remaining percentages (`oturum`, `hafta`, `premium`) and reset timestamps (`oturumY`, `haftaY`, `premiumY`).
- `BITEN[]`: `{ ne, kim, zaman }` completed delivery entries.
- `SISTEM`: `{ cpu, ramKullanilan, ramToplam, yuk, cekirdek, hizSiniri, ust }`.

## Building the macOS App Manually

```sh
swiftc -O -framework AppKit -framework WebKit uygulama/han/Han.swift -o Han
```

`scripts/kur.sh` packages this binary into `~/Applications/Han.app` with `Han.icns` (regenerable via `swift uygulama/han/ikon.swift out.png`) and writes your `node` and `komuta.js` paths into `Info.plist`.

## Verification & Tests

```sh
npm run check   # node --check on all JS/MJS files
npm test        # runs komuta/komuta.test.mjs (bridge security, SSE chat, walking, scorecard)
```

## Known Gaps / Bilinen Eksikler

- **Target-project helper scripts**: Komuta's *Start Worker*, *SQL Proof*, *Migration Backup & Test*, and *Review* actions expect project-specific helper scripts (`scripts/codex-isci.sh`, `scripts/codex-oku.sh`, `scripts/copilot-oku.sh`, `scripts/sql-kanit.sh`, `scripts/sql-uygula-test.sh`, `scripts/yedek/yedek.sh`) to exist inside your own target repository (`projeler.ana`). Those scripts depend on each project's stack and database setup, so they are not bundled here. All other features (3D office, live collector, limits, scorecard, roadmap, delivery feed, Claude Code streaming chat, Git acceptance & sandboxed merge, push/deploy, macOS app) work out of the box.
- **macOS focus**: System telemetry (`sistem.sh`), `launchd` setup (`scripts/kur.sh`), `sandbox-exec` merge isolation, and `Han.app` target macOS. The web UI and demo mode work on any OS with Node.js 20+ or Python 3.

## License

MIT.

---

## Türkçe Özet

**Han**, yapay zekâ kodlama işçilerinin canlı durumunu izlemek ve yönetmek için kodla çizilen izometrik bir 3B ofis ve yerel **Kontrol Kulesi** uygulamasıdır. Hiçbir 3B model dosyası veya derleme aracı (Vite vb.) gerektirmez; Three.js r128 (SRI doğrulamalı CDN) ile düz HTML/JS olarak çalışır.

- **Hızlı demo:** `npm run demo` (veya `python3 -m http.server 8765`) ile `komuta/ornek-durum.json` üzerinden tüm sayfaları hemen görebilirsin.
- **Tam canlı kurulum (macOS):** `bash scripts/kur.sh` komutu `han.config.json` dosyasını oluşturur, `launchd` ile Komuta köprüsünü ve 5 saniyelik canlı toplayıcıyı başlatır, çentik uyumlu `~/Applications/Han.app` uygulamasını derler ve Claude Code anlık kanca (`han-olay.sh`) örneğini yazdırır. Kaldırmak için `bash scripts/kaldir.sh` kullanılır.
- **Yapılandırma:** Tüm kişisel ve proje yolları, işçi listesi, CodexBar yolu, saat dilimi ve hava durumu konumu `han.config.json` dosyasından okunur (`han.config.example.json` şablon olarak depodadır).
- **Bilinen eksikler:** Komuta'dan işçi başlatma ve SQL kanıtı/yedek işlemleri, hedef projenin kendi `scripts/` klasöründe bulunan projeye özel yardımcı betikleri (`codex-isci.sh`, `sql-kanit.sh`, `sql-uygula-test.sh`, `yedek.sh`) çağırır; bu betikler projeye göre değiştiği için depoda yer almaz.
