#!/usr/bin/env bash
# Han tek komutluk macOS kurulumu:
# 1) Önkoşulları denetler (node >= 20, python3; isteğe bağlı swiftc, codexbar)
# 2) han.config.json yoksa örnekten oluşturur
# 3) Veri ve yapılandırma klasörlerini güvenli izinlerle (0700) hazırlar
# 4) LaunchAgent ile Komuta köprüsünü ve canlı toplayıcı döngüsünü kurar (--no-launchd ile atlanabilir)
# 5) Native macOS uygulamasını (~/Applications/Han.app) derler (--no-app ile atlanabilir)
# 6) Claude Code hook ayar parçasını ve tek kullanımlık giriş bağlantısını yazdırır
set -euo pipefail

KOK="$(cd "$(dirname "$0")/.." && pwd)"
NO_LAUNCHD=0
NO_APP=0
for arg in "$@"; do
  case "$arg" in
    --no-launchd) NO_LAUNCHD=1 ;;
    --no-app) NO_APP=1 ;;
    -h|--help)
      echo "Kullanım: bash scripts/kur.sh [--no-launchd] [--no-app]"
      exit 0 ;;
  esac
done

NODE_BIN="$(command -v node || true)"
PY_BIN="$(command -v python3 || true)"
if [ -z "$NODE_BIN" ]; then
  echo "Hata: node bulunamadı (Node 20+ gerekli)." >&2
  exit 1
fi
if [ -z "$PY_BIN" ]; then
  echo "Hata: python3 bulunamadı." >&2
  exit 1
fi
NODE_MAJOR="$("$NODE_BIN" -p 'process.versions.node.split(".")[0]')"
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "Hata: Node 20+ gerekli (mevcut: $("$NODE_BIN" -v))." >&2
  exit 1
fi

# 1) Yapılandırma dosyası
if [ ! -f "$KOK/han.config.json" ]; then
  cp "$KOK/han.config.example.json" "$KOK/han.config.json"
  echo "✓ han.config.json örnekten oluşturuldu. Proje yollarını ve konumunu bu dosyadan düzenleyebilirsin."
else
  echo "✓ Mevcut han.config.json kullanılıyor."
fi

AYAR_PY="$KOK/toplayici/ayar-oku.py"
OFIS="$("$PY_BIN" -I "$AYAR_PY" ofisDizini)"
CONFIG_DIR="$("$PY_BIN" -I "$AYAR_PY" configDizini)"
ISCI_DIR="$("$PY_BIN" -I "$AYAR_PY" isciDizini)"
ETIKET_ONEK="$("$PY_BIN" -I "$AYAR_PY" launchd.etiketOnEki)"
[ -z "$ETIKET_ONEK" ] && ETIKET_ONEK="com.han-office"
KOMUTA_LABEL="${ETIKET_ONEK}.komuta"
TOPLAYICI_LABEL="${ETIKET_ONEK}.toplayici"

# 2) Klasör izinleri
mkdir -p "$OFIS" "$CONFIG_DIR" "$ISCI_DIR"
chmod 700 "$OFIS" "$CONFIG_DIR" "$ISCI_DIR"
chmod +x "$KOK/komuta/han-olay.sh" "$KOK/toplayici/topla.sh" "$KOK/toplayici/topla-dongu.sh" \
  "$KOK/toplayici/sistem.sh" "$KOK/toplayici/yol-topla.sh" "$KOK/toplayici/limit-oku.py" \
  "$KOK/toplayici/is-ozet.py" "$KOK/toplayici/karne-topla.py" "$KOK/toplayici/ayar-oku.py"
echo "✓ Veri klasörleri hazır: $OFIS"

# 3) LaunchAgent kurulumu (macOS)
if [ "$NO_LAUNCHD" -eq 0 ] && [ "$(uname -s)" = "Darwin" ]; then
  LA_DIR="$HOME/Library/LaunchAgents"
  mkdir -p "$LA_DIR"
  NODE_DIR="$(dirname "$NODE_BIN")"
  ENV_PATH="$HOME/.local/bin:$NODE_DIR:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"

  KOMUTA_PLIST="$LA_DIR/${KOMUTA_LABEL}.plist"
  cat > "$KOMUTA_PLIST" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${KOMUTA_LABEL}</string>
  <key>ProgramArguments</key>
  <array>
    <string>${NODE_BIN}</string>
    <string>${KOK}/komuta/komuta.js</string>
  </array>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key>
    <string>${ENV_PATH}</string>
    <key>HAN_CONFIG</key>
    <string>${KOK}/han.config.json</string>
  </dict>
  <key>WorkingDirectory</key>
  <string>${KOK}/komuta</string>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <true/>
  <key>ThrottleInterval</key>
  <integer>10</integer>
  <key>Umask</key>
  <integer>63</integer>
  <key>StandardOutPath</key>
  <string>/dev/null</string>
  <key>StandardErrorPath</key>
  <string>${OFIS}/komuta-launch.stderr</string>
</dict>
</plist>
PLIST

  TOPLAYICI_PLIST="$LA_DIR/${TOPLAYICI_LABEL}.plist"
  cat > "$TOPLAYICI_PLIST" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${TOPLAYICI_LABEL}</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/bash</string>
    <string>${KOK}/toplayici/topla-dongu.sh</string>
  </array>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key>
    <string>${ENV_PATH}</string>
    <key>HAN_CONFIG</key>
    <string>${KOK}/han.config.json</string>
  </dict>
  <key>WorkingDirectory</key>
  <string>${KOK}/toplayici</string>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <true/>
  <key>ThrottleInterval</key>
  <integer>10</integer>
  <key>StandardOutPath</key>
  <string>/dev/null</string>
  <key>StandardErrorPath</key>
  <string>${OFIS}/toplayici-launch.stderr</string>
</dict>
</plist>
PLIST

  UID_CUR="$(id -u)"
  launchctl bootout "gui/${UID_CUR}/${KOMUTA_LABEL}" 2>/dev/null || true
  launchctl bootout "gui/${UID_CUR}/${TOPLAYICI_LABEL}" 2>/dev/null || true
  launchctl bootstrap "gui/${UID_CUR}" "$KOMUTA_PLIST"
  launchctl bootstrap "gui/${UID_CUR}" "$TOPLAYICI_PLIST"
  echo "✓ LaunchAgent servisleri başlatıldı: ${KOMUTA_LABEL}, ${TOPLAYICI_LABEL}"
fi

# 4) Native macOS uygulaması (Han.app)
if [ "$NO_APP" -eq 0 ] && [ "$(uname -s)" = "Darwin" ]; then
  if command -v swiftc >/dev/null 2>&1; then
    APP_DIR="$HOME/Applications/Han.app"
    mkdir -p "$APP_DIR/Contents/MacOS" "$APP_DIR/Contents/Resources"
    swiftc -O -framework AppKit -framework WebKit "$KOK/uygulama/han/Han.swift" -o "$APP_DIR/Contents/MacOS/Han"
    if [ -f "$KOK/uygulama/han/Han.icns" ]; then
      cp "$KOK/uygulama/han/Han.icns" "$APP_DIR/Contents/Resources/Han.icns"
    fi
    cat > "$APP_DIR/Contents/Info.plist" <<INFO
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleExecutable</key>
  <string>Han</string>
  <key>CFBundleIdentifier</key>
  <string>${ETIKET_ONEK}.app</string>
  <key>CFBundleName</key>
  <string>Han</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleVersion</key>
  <string>1.0</string>
  <key>CFBundleShortVersionString</key>
  <string>1.0</string>
  <key>CFBundleIconFile</key>
  <string>Han</string>
  <key>NSHighResolutionCapable</key>
  <true/>
  <key>HanNodePath</key>
  <string>${NODE_BIN}</string>
  <key>HanKomutaPath</key>
  <string>${KOK}/komuta/komuta.js</string>
  <key>HanLaunchdLabel</key>
  <string>${KOMUTA_LABEL}</string>
</dict>
</plist>
INFO
    echo "✓ macOS uygulaması derlendi: $APP_DIR"
  else
    echo "! swiftc bulunamadı; Han.app derlemesi atlandı (Xcode Command Line Tools kuruluysa tekrar çalıştırabilirsin)."
  fi
fi

echo ""
echo "Claude Code anlık durum kancası (isteğe bağlı) için ~/.claude/settings.json içine şunu ekle:"
sed "s|__HAN_ROOT__|${KOK}|g" "$KOK/scripts/ornek-claude-hooks.json"
echo ""
echo "Giriş bağlantısı üretmek için:"
echo "  ${NODE_BIN} ${KOK}/komuta/komuta.js --giris"
