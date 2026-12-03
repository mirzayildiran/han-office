**Türkçe** · [English](README.en.md)

# Han

Yapay zekâ kodlama işçilerin için kodla çizilen, canlı, izometrik bir 3B ofis ve tam yerel bir **Kontrol Kulesi**.

Her işçi kendi odasındaki masasında oturur ve çalışırken klavyeye basar. Test çalıştırırken canlı terminal ekranına geçer, boştayken koridordan mola odasına yürür. 5 saatlik kotası azalınca **Shabby**'ye (waffle) ya da **Starbucks**'a (kahve) gider, haftalık kotası bitince **Haydarpaşa yurdunda** uyur. Etrafında gece-gündüz döngüsü, mevsimler, trafik, yayalar, kuşlar ve canlı hava durumu olan, kodla üretilmiş bir şehir vardır.

3B sahnedeki her şey Three.js r128 ile kodda çizilir (Subresource Integrity ile yüklenir): **3B model dosyası yok, derleme adımı yok, npm bağımlılığı sıfır**.

![Han izometrik ofis](docs/han-ofis.png)

![İşçiler sayfası](docs/han-isciler.png)

*Görüntüler örnek veriyle demo modundan (`npm run demo`) alındı.*

## Özellikler

- **İzometrik 3B ofis (`komuta/ofis.html`)**: Kodla üretilen odalar (Şef, iOS, Sunucu, İçerik ve Belgeler, İnceleme, Firebase, Mola Odası, Çalışma Odası), dışarıda kafeler ve yurt. Ayarladığın şehir için canlı Open-Meteo hava durumu (yağmur, kar, bulut), saat dilimine göre gece-gündüz döngüsü. Histerezisli yürüme (`ofis-yuru.js`) sayesinde işçiler masa ile mola odası arasında gidip gelip titremez.
- **Kontrol Kulesi sayfaları (daraltılabilir kenar çubuğu)**:
  - `ofis.html`: canlı 3B izometrik ofis
  - `isciler.html`: canlı işçi listesi, oda süzgeci ve işçi inceleme paneli
  - `bitenler.html`: günlük teslim çubukları ve aramayla teslim akışı
  - `limitler.html`: sağlayıcı kota göstergeleri (Claude, Codex, AGY/Gemini, Copilot) ve Mac'in CPU, RAM ve ısı ölçümleri
  - `karne.html`: model karnesi ve Wilson puanlı görev yönlendirici ("hangi iş hangi modele?")
  - `yol.html`: etkin işçilerle canlı eşleştirilen faz ve adım yol haritası
  - `komuta.html`: yerel komuta kokpiti. Çok oturumlu, akışlı Claude Code sohbeti (PNG/JPG/WebP/PDF ekleriyle), işçi başlatma ve durdurma, kabul ve korumalı alanda birleştirme kontrolleri, GLM kuyruğu, SQL kanıtı ve migration önizlemeleri, push ve dağıtım kapıları
- **Canlı toplayıcı (`toplayici/`)**: Yerel süreçleri, Claude Code dökümlerini, arka plan komutlarını, `xcodebuild`'i, Codex CLI ve Desktop'ı, GLM'yi, Gemini/AGY ailelerini, Copilot'ı, CodexBar kotalarını ve macOS donanım verilerini 5 saniyede bir okur. Claude Code kancalarıyla anında da uyanır.
- **Yerel macOS uygulaması (`uygulama/han/`)**: Çerçevesiz, çentiğe uyumlu, tam ekran bir `WKWebView` uygulaması (`Han.app`). Yerel köprüden tek kullanımlık giriş bağlantısını kendisi alır.

## Hızlı başlangıç (demo modu)

Bağımlılık ya da derleme adımı gerekmez. Yerleşik, bağımlılıksız önizleme sunucusunu (ya da herhangi bir statik sunucuyu) çalıştır:

```sh
npm run demo
# ya da:
python3 -m http.server 8765
```

Sonra `http://127.0.0.1:8765/ofis.html` adresini aç (`python3 -m http.server` kullanıyorsan `http://127.0.0.1:8765/komuta/ofis.html`). Canlı bir `durum.js` yoksa bütün sayfalar örnek veriyi `komuta/ornek-durum.json` dosyasından yükler; demo modunu her zaman `?demo=1` ile de zorlayabilirsin.

## Tam canlı kurulum (macOS)

**Node.js 20+** ve **Python 3** (yalnız standart kütüphane) gerekir. İsteğe bağlı olanlar: **Xcode Command Line Tools** (`Han.app`'i derlemek için `swiftc`), **CodexBar** (canlı kullanım kotaları için) ve **Claude Code** / **Codex CLI** / **AGY CLI**.

### Tek komutla kurulum

```sh
bash scripts/kur.sh
```

`scripts/kur.sh` şunları yapar:
1. `han.config.example.json`'dan `han.config.json` oluşturur (yoksa).
2. Güvenli (`0700`) ofis verisi ve ayar klasörlerini oluşturur.
3. İki macOS `launchd` ajanını kurup yükler (`<etiketOnEki>.komuta` ve `<etiketOnEki>.toplayici`).
4. Bulduğu `node` yolunu ve depo yolunu `Info.plist`'e yazarak `~/Applications/Han.app`'i derler.
5. Claude Code kanca parçasını ve giriş bağlantısı komutunu yazdırır.

Seçenekler: `--no-launchd` (LaunchAgent'ları atla), `--no-app` (`Han.app` derlemesini atla).

LaunchAgent'ları ve `~/Applications/Han.app`'i kaldırmak için (ayarların ve geçmişin silinmez):

```sh
bash scripts/kaldir.sh
```

### Giriş bağlantısını elle üretmek

Komuta köprüsü yalnız `127.0.0.1:8766` adresini dinler. Kısa ömürlü (2 dakika), tek kullanımlık giriş bağlantıları kullanır; bağlantı 12 saatlik bir `sessionStorage` jetonuyla (`X-Komuta-Oturum`) değiştirilir:

```sh
npm run login
# aynısı:
node komuta/komuta.js --giris
```

### Claude Code anlık güncelleme kancası

Claude Code oturumlarının, döküm zaman damgalarını beklemeden anında etkin ya da boşta görünmesi için `scripts/ornek-claude-hooks.json` dosyasındaki parçayı (`__HAN_ROOT__` yerine depo yolunu yazarak) `~/.claude/settings.json` dosyasına ekle:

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

## Yapılandırma (`han.config.json`)

`han.config.example.json` dosyasını `han.config.json` olarak kopyala (git'e girmez) ve kendi ortamına göre düzenle:

| Anahtar | Amacı |
| --- | --- |
| `projeAdi` | Yol haritası ve karne sayfalarında görünen ad |
| `ofisDizini` | `durum.js`, `karne.js`, `yol.js` ve sohbet kayıtları için çalışma verisi klasörü (varsayılan `~/.han-office`) |
| `configDizini` | `0700` izinli giriş/kimlik kodu klasörü (varsayılan `~/.config/han-office`) |
| `isciDizini` | İşçi brifleri, raporlar (`kabul.txt`, `son.md`) ve `glm-kuyruk/` |
| `projeler.ana` | Ana projenin Git deposu yolu |
| `projeler.dagitim` | Temiz dağıtım kopyasının yolu (Komuta'nın dağıtım kapısı kullanır) |
| `projeler.ek` | Canlı toplayıcının taradığı ek proje yolları |
| `projeler.worktreeOnek` | `projeler.ana`'nın yanındaki işçi worktree'leri için ön ek (varsayılan `han-worker-`) |
| `canli.saglikUrl` | Dağıtımdan sonra kontrol edilen sağlık adresi |
| `yolHaritasi` | `yol.js`'e derlenen yol haritası JSON dosyasının yolu |
| `karne.dersler`, `karne.kayit` | Karne markdown ve TSV kayıtlarının yolları |
| `sunucu.host`, `sunucu.port` | Köprünün dinlediği adres (varsayılan `127.0.0.1:8766`) |
| `limit.codexbarYolu` | `codexbar` programının yolu (varsayılan `/opt/homebrew/bin/codexbar`) |
| `saatDilimi` | Saatler, gece-gündüz, mevsimler ve hava durumu için IANA saat dilimi (varsayılan `Europe/Istanbul`) |
| `havaDurumu` | 3B sahnedeki canlı Open-Meteo hava durumu için `{ sehir, enlem, boylam }` |
| `ozetleyici` | İsteğe bağlı, görevleri sade dille özetleyen Claude Haiku özetleyicisini açar ya da kapatır |
| `modeller` | Claude, Codex (`basit`/`orta`/`ust`) ve GLM model kimlikleri |
| `isciler` | İşçi listesi (`id`, `ad`, `model`, `oda`, `havuz`, `gorev`) |
| `oturumlar` | İlk açılışta oluşturulan varsayılan sohbet oturumları |
| `launchd.etiketOnEki` | macOS LaunchAgent etiketlerinin ön eki (varsayılan `com.han-office`) |

## Desteklenen işçiler

- **Claude Code**: Çalışan süreçler, `~/.claude/projects/*.jsonl` dökümleri, etkin arka plan komutları, `xcodebuild` simülatör çalıştırmaları ve anlık `UserPromptSubmit`/`Stop` kancalarıyla bulunur.
- **Codex CLI ve ChatGPT Codex Desktop**: `codex exec` / `codex-isci.sh` süreçleri ve `~/.codex/sessions/*.jsonl` dosyalarıyla bulunur.
- **Gemini / AGY**: Çalışan `agy` CLI süreçlerinden model ailesine göre (`neon`, `hydrogen` vb.) bulunur.
- **GLM**: Ayarladığın GLM modelini kullanan `codex exec` çalıştırmalarından bulunur; Komuta'da yerleşik, 2 yuvalı bir kuyrukla yönetilir.
- **GitHub Copilot**: İnceleme betiği çalıştırmalarından (`scripts/copilot-oku.sh`) bulunur; boştayken çalışma odasında oturur.

## Durum JSON biçimi

Canlı toplayıcı `durum.js` dosyasını (`window.OFIS = ...; window.LIMIT = ...; window.BITEN = ...; window.SISTEM = ...;`) `eval` kullanılmadan okunan düz veri olarak yazar. Demo modunda `komuta/ornek-durum.json` aynı yapıyı taşır:

- `OFIS.workers[]`: `{ id, name, model, state, oda, task, plain, since, dal }`; `state` değeri `calisiyor`, `test`, `bekliyor` ya da `yurtta` olur.
- `LIMIT`: `{ claude, codex, agy, copilot }` için kalan yüzdeler (`oturum`, `hafta`, `premium`) ve sıfırlanma zamanları (`oturumY`, `haftaY`, `premiumY`).
- `BITEN[]`: `{ ne, kim, zaman }` biçiminde tamamlanan teslimler.
- `SISTEM`: `{ cpu, ramKullanilan, ramToplam, yuk, cekirdek, hizSiniri, ust }`.

## macOS uygulamasını elle derlemek

```sh
swiftc -O -framework AppKit -framework WebKit uygulama/han/Han.swift -o Han
```

`scripts/kur.sh` bu programı `Han.icns` ile birlikte `~/Applications/Han.app` içine paketler (simge `swift uygulama/han/ikon.swift out.png` ile yeniden üretilebilir) ve `node` ile `komuta.js` yollarını `Info.plist`'e yazar.

## Doğrulama ve testler

```sh
npm run check   # bütün JS/MJS dosyalarında node --check
npm test        # komuta/komuta.test.mjs (köprü güvenliği, SSE sohbet, yürüme, karne)
```

## Bilinen eksikler

- **Hedef projedeki yardımcı betikler**: Komuta'nın *İşçi Başlat*, *SQL Kanıtı*, *Migration Yedek ve Test* ve *İnceleme* eylemleri, kendi hedef deponda (`projeler.ana`) projeye özel yardımcı betiklerin bulunmasını bekler: `scripts/codex-isci.sh`, `scripts/codex-oku.sh`, `scripts/copilot-oku.sh`, `scripts/sql-kanit.sh`, `scripts/sql-uygula-test.sh`, `scripts/yedek/yedek.sh`. Bu betikler her projenin yapısına ve veritabanına bağlı olduğu için burada yer almaz. Diğer bütün özellikler kurulumdan hemen sonra çalışır: 3B ofis, canlı toplayıcı, limitler, karne, yol haritası, teslim akışı, Claude Code akışlı sohbeti, Git kabulü ve korumalı alanda birleştirme, push ve dağıtım, macOS uygulaması.
- **macOS odaklı**: Sistem ölçümleri (`sistem.sh`), `launchd` kurulumu (`scripts/kur.sh`), `sandbox-exec` ile birleştirme yalıtımı ve `Han.app` macOS içindir. Web arayüzü ve demo modu Node.js 20+ ya da Python 3 olan her işletim sisteminde çalışır.

## Lisans

MIT.
