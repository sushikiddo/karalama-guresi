// Oyunu Safari motorunda (WebKit) dört iPhone boyunda sessizce oynatır. Yalnız Mac, Command Line Tools yeter; Xcode ve simülatör gerekmez.
// Kullanım: CLAUDE.md, "Çalıştırma".
import AppKit
import WebKit

struct Hata: Error { let m: String }
struct Tur { let ad: String; let w: Double; let h: Double; let ic: [Int]; let iki: Bool; let dondur: Bool }
let kok = CommandLine.arguments[1], cikti = CommandLine.arguments[2]

let enjekte = """
window.__hata=[];
addEventListener('error',e=>__hata.push('HATA '+e.message+' '+(e.filename||'')+':'+e.lineno));
addEventListener('unhandledrejection',e=>__hata.push('SOZ '+(e.reason&&e.reason.stack||e.reason)));
const ce=console.error; console.error=(...a)=>{__hata.push('KONSOL '+a.join(' '));ce(...a)};
// Hoparlore giden her yol sifirlanir: deneme sessizdir.
const bagla=AudioNode.prototype.connect;
AudioNode.prototype.connect=function(h,...k){ if(h instanceof AudioDestinationNode){const g=this.context.createGain();g.gain.value=0;bagla.call(this,g);bagla.call(g,h);return h;} return bagla.call(this,h,...k);};
"""
let denet = """
const s=[],vw=innerWidth,vh=innerHeight;
if(document.documentElement.scrollWidth>vw+1||scrollY>0) s.push('KAYIYOR');
document.querySelectorAll('button,a.dugme').forEach(b=>{ if(b.closest('[hidden]'))return; const st=getComputedStyle(b); if(st.display==='none'||st.visibility==='hidden')return;
 const r=b.getBoundingClientRect(); if(!r.width)return; const n=b.id||b.dataset.renk||b.dataset.hamle||b.textContent.trim();
 const c=b.classList.contains('kalem-cubuk'); const alt=Math.min(r.bottom,vh);
 if(r.width<43||alt-Math.max(r.top,0)<43)s.push('KUCUK '+n+' '+Math.round(r.width)+'x'+Math.round(alt-r.top));
 if(r.left<-2||r.top<-2||r.right>vw+2||r.bottom>vh+(c?28:2))s.push('TASMA '+n+' '+Math.round(r.right)+','+Math.round(r.bottom));
 if(!b.disabled){const e=document.elementFromPoint(r.x+r.width/2,Math.max(r.top,0)+(alt-Math.max(r.top,0))/2); if(e&&!b.contains(e))s.push('ORTULU '+n+' <- '+(e.id||e.className));}
}); return s.join('; ');
"""

@MainActor final class Sayfa {
  let t: Tur; let web: WKWebView; let win: NSWindow; var sorun: [String] = []; var no = 0
  init(_ t: Tur) {
    self.t = t
    let c = WKWebViewConfiguration(); c.websiteDataStore = .nonPersistent()
    let css = t.ic.reduce(0,+) == 0 ? "" : "addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=':root{--guvenli-ust:\(t.ic[0])px!important;--guvenli-sag:\(t.ic[1])px!important;--guvenli-alt:\(t.ic[2])px!important;--guvenli-sol:\(t.ic[3])px!important}';document.head.append(s)});"
    c.userContentController.addUserScript(WKUserScript(source: enjekte + css, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    let r = NSRect(x: 0, y: 0, width: t.w, height: t.h)
    web = WKWebView(frame: r, configuration: c)
    let gizle = NSSelectorFromString("_setWindowOcclusionDetectionEnabled:")
    if web.responds(to: gizle) { typealias F = @convention(c) (AnyObject, Selector, Bool) -> Void
      unsafeBitCast(web.method(for: gizle), to: F.self)(web, gizle, false) }
    win = NSWindow(contentRect: r, styleMask: .borderless, backing: .buffered, defer: false)
    win.contentView = web; win.alphaValue = 0; win.ignoresMouseEvents = true; win.orderBack(nil)
  }
  func js(_ s: String) async throws -> Any? { try await web.callAsyncJavaScript(s, arguments: [:], in: nil, contentWorld: .page) }
  func yaz(_ s: String) async throws -> String { "\(try await js("return String(\(s))") ?? "")" }
  func uyu(_ ms: Int) async { try? await Task.sleep(nanoseconds: UInt64(ms) * 1_000_000) }
  func fare(_ tip: NSEvent.EventType, _ x: Double, _ y: Double) {
    no += 1
    let e = NSEvent.mouseEvent(with: tip, location: NSPoint(x: x, y: web.frame.height - y), modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: win.windowNumber, context: nil, eventNumber: no, clickCount: 1, pressure: tip == .leftMouseUp ? 0 : 1)!
    switch tip { case .leftMouseDown: web.mouseDown(with: e); case .leftMouseUp: web.mouseUp(with: e); default: web.mouseDragged(with: e) }
  }
  func dokun(_ x: Double, _ y: Double) async { fare(.leftMouseDown, x, y); await uyu(30); fare(.leftMouseUp, x, y); await uyu(120) }
  func tikla(_ sec: String) async throws {
    let v = try await js("const e=document.querySelector('\(sec)'); if(!e||e.disabled||e.closest('[hidden]'))return null; const r=e.getBoundingClientRect(); return r.width?[r.x+r.width/2,(r.top+Math.min(r.bottom,innerHeight))/2]:null")
    guard let p = v as? [Double] else { throw Hata(m: "dugme yok: \(sec), ekran \(try await yaz("__oyun.ekran"))") }
    await dokun(p[0], p[1])
  }
  func ciz(_ n: [(Double, Double)]) async { fare(.leftMouseDown, n[0].0, n[0].1); for p in n.dropFirst() { await uyu(12); fare(.leftMouseDragged, p.0, p.1) }; await uyu(12); fare(.leftMouseUp, n.last!.0, n.last!.1); await uyu(150) }
  func bekle(_ e: [String], _ ms: Int = 20000) async throws -> String {
    let b = Date(); var s = ""
    while Date().timeIntervalSince(b) * 1000 < Double(ms) { s = (try? await yaz("window.__oyun?.ekran")) ?? ""; if e.contains(s) { return s }; await uyu(60) }
    throw Hata(m: "beklenen \(e), gelen \(s)")
  }
  func cek(_ ad: String, _ ms: Int = 250) async throws {
    await uyu(ms)
    let d = "\(try await js(denet) ?? "")"; if !d.isEmpty { sorun.append("\(ad): \(d)") }
    let k = WKSnapshotConfiguration(); k.snapshotWidth = NSNumber(value: Double(web.frame.width))
    let im = try await web.takeSnapshot(configuration: k)
    if let tf = im.tiffRepresentation, let b = NSBitmapImageRep(data: tf), let j = b.representation(using: .jpeg, properties: [.compressionFactor: 0.85]) { try j.write(to: URL(fileURLWithPath: "\(cikti)/\(t.ad)-\(ad).jpg")) }
  }
  func boyut(_ w: Double, _ h: Double) { win.setContentSize(NSSize(width: w, height: h)) }
  func hamle(_ h: [String]) async throws { for x in h { try await tikla(".hamle-kart[data-hamle=\"\(x)\"]") } }

  func oyna() async {
    do {
      web.load(URLRequest(url: URL(string: "\(kok)/?hiz=4")!))
      _ = try await bekle(["giris"]); try await cek("01-giris", 700)
      try await tikla(t.iki ? "#btn-iki" : "#btn-tek"); _ = try await bekle(["cizim"]); try await cek("02-not")
      let cx = t.w / 2, cy = t.h * 0.45, r = min(t.w, t.h) * 0.17
      await ciz((0...24).map { let a = Double($0) / 24 * 2 * Double.pi; return (cx + cos(a) * r, cy + sin(a) * r * 1.1) })
      if try await yaz("document.getElementById('cizim-not').hidden") != "true" { sorun.append("not kapanmadi") }
      try await tikla(".boya-dugme[data-renk=\"kirmizi\"]"); await dokun(cx, cy)
      try await cek("03-cizim")
      if t.dondur { boyut(t.h, t.w); try await cek("03b-cizim-yan", 500); boyut(t.w, t.h); await uyu(400) }
      try await tikla("#btn-cizim-hazir")
      if t.iki { _ = try await bekle(["perde"]); try await cek("04-perde"); try await tikla("#btn-perde-tamam"); _ = try await bekle(["cizim"]); try await tikla("#btn-hazir-ver"); try await cek("04b-hazir-karakter"); try await tikla("#btn-cizim-hazir") }
      _ = try await bekle(["tanisma"]); try await cek("05-tanisma", 900)
      let guc = try await yaz("JSON.stringify([__oyun.a,__oyun.b])")
      for _ in 0..<50 { if try await yaz("__oyun.ses.yuklenen") == "19" { break }; await uyu(100) }
      let ses = try await yaz("JSON.stringify(__oyun.ses)")
      try await tikla("#btn-muzik"); await uyu(900); let sus = try await yaz("JSON.stringify(__oyun.ses)"); try await tikla("#btn-muzik")
      try await tikla("#btn-tanisma-devam")
      let sira = [["atil","celme","dur"],["celme","dur","atil"],["dur","atil","celme"],["atil","atil","celme"],["dur","dur","atil"]]
      var i = 0; var ek = false
      while i < 9 {
        let e = try await bekle(["hamle","perde","cizim","poster"])
        if e == "poster" { break }
        if e == "perde" { try await tikla("#btn-perde-tamam"); continue }
        if e == "cizim" { await ciz((0...6).map { (cx - r * 0.6 + Double($0) * r * 0.25, cy - Double($0) * r * 0.07) }); if !ek { ek = true; try await cek("08-ek-cizgi") }; try await tikla("#btn-cizim-hazir"); await uyu(200); continue }
        try await hamle(sira[i % 5]); if i == 0 { try await cek("06-hamle") }
        try await tikla("#btn-hamle-tamam")
        if t.iki { _ = try await bekle(["perde"]); try await tikla("#btn-perde-tamam"); _ = try await bekle(["hamle"]); try await hamle(sira[(i + 1) % 5]); try await tikla("#btn-hamle-tamam") }
        _ = try await bekle(["dovus"])
        if i == 0 {
          for _ in 0..<200 { if try await yaz("document.getElementById('kart-sebep').hidden") == "false" { break }; await uyu(20) }
          try await cek("07-dovus", 0)
          if t.dondur { boyut(t.h, t.w); try await cek("07b-dovus-yan", 350); boyut(t.w, t.h) }
        }
        if try await bekle(["raunt","poster"], 40000) == "raunt" { if i == 0 { try await cek("07c-raunt") }; try await tikla("#btn-raunt-devam"); await uyu(250) }
        i += 1
      }
      _ = try await bekle(["poster"]); try await cek("09-poster", 900)
      let p = try await yaz("(i=>i.naturalWidth+'x'+i.naturalHeight)(document.getElementById('poster-resim'))")
      let h = try await yaz("__hata.join(' | ')"); if !h.isEmpty { sorun.append(h) }
      try await tikla("#btn-bir-daha"); _ = try await bekle(["giris"])
      print("[\(t.ad)] BITTI raunt=\(i) poster=\(p)\n   karakterler \(guc)\n   ses \(ses)\n   muzik kapali \(sus)")
    } catch { sorun.append("COKTU \(error) | " + ((try? await yaz("(window.__hata||[]).join(' | ')")) ?? "")); try? await cek("99-cokus", 0) }
    print("[\(t.ad)] " + (sorun.isEmpty ? "SORUN YOK" : "SORUN:\n   " + sorun.joined(separator: "\n   ")))
  }
}
let app = NSApplication.shared; app.setActivationPolicy(.prohibited)
setvbuf(stdout, nil, _IOLBF, 0)
let turlar = [
  Tur(ad: "iphone-safari", w: 390, h: 664, ic: [0,0,0,0], iki: false, dondur: true),
  Tur(ad: "iphone-tam", w: 393, h: 852, ic: [59,0,34,0], iki: true, dondur: false),
  Tur(ad: "iphone-kucuk", w: 375, h: 548, ic: [0,0,0,0], iki: true, dondur: false),
  Tur(ad: "iphone-yan", w: 844, h: 340, ic: [0,59,21,59], iki: false, dondur: false),
]
Task { @MainActor in
  await withTaskGroup(of: Void.self) { g in for t in turlar { g.addTask { await Sayfa(t).oyna() } } }
  exit(0)
}
DispatchQueue.main.asyncAfter(deadline: .now() + 110) { print("SURE DOLDU"); exit(2) }
app.run()
