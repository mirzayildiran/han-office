// Han: komuta köprüsünden tek kullanımlık giriş linki alır, kendi penceresinde (WKWebView) açar.
// Node, komuta.js ve launchd etiketi Info.plist (kur.sh yazar) ya da ortam değişkenlerinden okunur.
import AppKit
import WebKit

func plistDegeri(_ anahtar: String) -> String? {
    guard let v = Bundle.main.object(forInfoDictionaryKey: anahtar) as? String, !v.isEmpty else { return nil }
    return v
}

let env = ProcessInfo.processInfo.environment
let node = env["HAN_NODE"]
    ?? plistDegeri("HanNodePath")
    ?? (FileManager.default.isExecutableFile(atPath: "/opt/homebrew/bin/node") ? "/opt/homebrew/bin/node" : "/usr/local/bin/node")
let komuta = env["HAN_KOMUTA"]
    ?? plistDegeri("HanKomutaPath")
    ?? (NSHomeDirectory() + "/.han-office/komuta/komuta.js")
let launchdEtiketi = env["HAN_LAUNCHD_LABEL"]
    ?? plistDegeri("HanLaunchdLabel")
    ?? "com.han-office.komuta"

func kabuk(_ yol: String, _ arg: [String]) -> String? {
    let p = Process(); p.executableURL = URL(fileURLWithPath: yol); p.arguments = arg
    let o = Pipe(); p.standardOutput = o; p.standardError = Pipe()
    do { try p.run() } catch { return nil }
    p.waitUntilExit()
    guard p.terminationStatus == 0 else { return nil }
    return String(data: o.fileHandleForReading.readDataToEndOfFile(), encoding: .utf8)?
        .trimmingCharacters(in: .whitespacesAndNewlines)
}

func girisLinki() -> URL? {
    if let s = kabuk(node, [komuta, "--giris"]), let u = URL(string: s) { return u }
    _ = kabuk("/bin/launchctl", ["kickstart", "gui/\(getuid())/\(launchdEtiketi)"])
    Thread.sleep(forTimeInterval: 3)
    if let s = kabuk(node, [komuta, "--giris"]), let u = URL(string: s) { return u }
    return nil
}

final class HanPenceresi: NSWindow {
    override var canBecomeKey: Bool { true }
    override var canBecomeMain: Bool { true }
}

final class Uygulama: NSObject, NSApplicationDelegate, NSWindowDelegate, WKNavigationDelegate, WKUIDelegate {
    var pencere: NSWindow!
    var web: WKWebView!
    private let arkaPlan = NSColor(srgbRed: 11.0 / 255, green: 15.0 / 255, blue: 20.0 / 255, alpha: 1)
    private let ekranSeviyesi = NSWindow.Level(rawValue: NSWindow.Level.mainMenu.rawValue - 1)
    private var centik: String?

    func applicationDidFinishLaunching(_ n: Notification) {
        NSApp.presentationOptions = [.autoHideMenuBar, .autoHideDock]
        let ayar = WKWebViewConfiguration()
        ayar.websiteDataStore = .default()
        web = WKWebView(frame: .zero, configuration: ayar)
        web.navigationDelegate = self; web.uiDelegate = self
        web.setValue(false, forKey: "drawsBackground")
        web.underPageBackgroundColor = arkaPlan
        web.wantsLayer = true
        web.layer?.backgroundColor = arkaPlan.cgColor
        let ekran = NSScreen.main
        let cerceve = ekran?.frame ?? NSRect(x: 0, y: 0, width: 1440, height: 900)
        pencere = HanPenceresi(contentRect: cerceve, styleMask: [.borderless, .miniaturizable],
                               backing: .buffered, defer: false)
        pencere.delegate = self
        pencere.title = "Han"
        pencere.collectionBehavior.insert(.fullScreenNone)
        pencere.level = ekranSeviyesi
        pencere.backgroundColor = arkaPlan
        pencere.hasShadow = false
        pencere.contentView = web
        pencere.setFrame(cerceve, display: false)
        centigiAyarla(ekran)
        menuKur()
        pencere.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        yukle()
    }

    private func centigiAyarla(_ ekran: NSScreen?) {
        let yukseklik = ekran?.safeAreaInsets.top ?? 0
        // Çentiğin solundaki alanın genişliği ve sağ alanın başladığı x: üst çipler çentiğin iki yanına dizilir
        let sol = ekran?.auxiliaryTopLeftArea?.width ?? 0
        let sagBas = ekran?.auxiliaryTopRightArea?.minX ?? 0
        let anahtar = "\(yukseklik)|\(sol)|\(sagBas)"
        guard anahtar != centik else { return }
        centik = anahtar
        let kaynak = """
        (() => {
            const uygula = () => {
                const s = document.documentElement.style;
                s.setProperty('--centik', '\(yukseklik)px');
                s.setProperty('--centik-sol', '\(sol)px');
                s.setProperty('--centik-sag-bas', '\(sagBas)px');
                document.documentElement.classList.toggle('centikli', \(yukseklik > 0 && sol > 0 ? "true" : "false"));
            };
            if (document.documentElement) {
                uygula();
            } else {
                const gozlemci = new MutationObserver(() => {
                    if (!document.documentElement) return;
                    gozlemci.disconnect();
                    uygula();
                });
                gozlemci.observe(document, { childList: true });
            }
        })();
        """
        let icerik = web.configuration.userContentController
        icerik.removeAllUserScripts()
        icerik.addUserScript(WKUserScript(source: kaynak, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        if web.url != nil { web.evaluateJavaScript(kaynak, completionHandler: nil) }
    }

    private func pencereyiYerlestir() {
        guard let pencere, let ekran = pencere.screen ?? NSScreen.main else { return }
        let cerceve = ekran.frame
        if pencere.frame != cerceve { pencere.setFrame(cerceve, display: true) }
        centigiAyarla(ekran)
    }

    func applicationDidChangeScreenParameters(_ n: Notification) { pencereyiYerlestir() }
    func windowDidChangeScreen(_ n: Notification) { pencereyiYerlestir() }
    func applicationDidBecomeActive(_ n: Notification) { pencere?.level = ekranSeviyesi }
    func applicationDidResignActive(_ n: Notification) { pencere?.level = .normal }

    func yukle() {
        DispatchQueue.global().async {
            let u = girisLinki()
            DispatchQueue.main.async {
                if let u { self.web.load(URLRequest(url: u)) }
                else { self.web.loadHTMLString("<body style='background:#0b0f14;color:#ece9f2;font:15px -apple-system;padding:calc(40px + var(--centik, 0px)) 40px 40px'>Han köprüsü açılamadı. Cmd+R ile yeniden dene.</body>", baseURL: nil) }
            }
        }
    }

    @objc func yenile() { if web.url?.host == "127.0.0.1" { web.reload() } else { yukle() } }
    @objc func kapat() { pencere.close() }

    func menuKur() {
        let ana = NSMenu()
        let a = NSMenuItem(); ana.addItem(a)
        let m = NSMenu()
        m.addItem(withTitle: "Yenile", action: #selector(yenile), keyEquivalent: "r").target = self
        m.addItem(.separator())
        m.addItem(withTitle: "Han'dan Çık", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        a.submenu = m
        let d = NSMenuItem(); ana.addItem(d)
        let dm = NSMenu(title: "Düzen")
        dm.addItem(withTitle: "Kes", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        dm.addItem(withTitle: "Kopyala", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        dm.addItem(withTitle: "Yapıştır", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        dm.addItem(withTitle: "Tümünü Seç", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        d.submenu = dm
        let w = NSMenuItem(); ana.addItem(w)
        let wm = NSMenu(title: "Pencere")
        wm.addItem(withTitle: "Küçült", action: #selector(NSWindow.miniaturize(_:)), keyEquivalent: "m")
        wm.addItem(withTitle: "Kapat", action: #selector(kapat), keyEquivalent: "w").target = self
        w.submenu = wm
        NSApp.mainMenu = ana
    }

    // Dış linkler varsayılan tarayıcıda; Han içi gezinme pencerede kalır.
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let u = a.request.url, let h = u.host, h != "127.0.0.1", h != "localhost", a.navigationType == .linkActivated {
            NSWorkspace.shared.open(u); decisionHandler(.cancel); return
        }
        decisionHandler(.allow)
    }
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures f: WKWindowFeatures) -> WKWebView? {
        if let u = a.request.url { NSWorkspace.shared.open(u) }
        return nil
    }
    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let al = NSAlert(); al.messageText = m; al.runModal(); completionHandler()
    }
    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let al = NSAlert(); al.messageText = m; al.addButton(withTitle: "Tamam"); al.addButton(withTitle: "Vazgeç")
        completionHandler(al.runModal() == .alertFirstButtonReturn)
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ s: NSApplication) -> Bool { true }
}

let app = NSApplication.shared
let d = Uygulama()
app.delegate = d
app.setActivationPolicy(.regular)
app.run()
