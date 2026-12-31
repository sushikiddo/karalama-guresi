# Karalama güreşi

Linkle açılan, kurulumsuz tarayıcı oyunu. Bir karalama çizersin, ayaklanır, defterin üstünde rakibiyle kapışır; defterden masaya düşen raundu kaybeder, iki raunt alan kazanır. Telefon ve iPad (parmak ve Apple Pencil) için. Ölçü: komik mi, çizmek rahat mı.

## Kurallar (kullanıcıyla kararlaştırıldı)
- Dövüş gizli hamleyle: her raunt üç hamle sırayla, gizlice seçilir. Atıl, Çelme'yi; Çelme, Dur'u; Dur, Atıl'ı yener. Canlı düğme yok.
- Raundu kaybeden (maç bitmediyse) çizimine bir çizgi ekler.
- Çizimin kaba şekli sonucu etkiler, güzelliği etkilemez: geniş gövde ağır ve yavaş; uzun boy uzağa yetişir ama kolay devrilir; sivri uç sert iter; yuvarlak devrilince kalkar.
- Mürekkep sınırlı, ekrana göre değil karaktere göre ölçülür. Çizimde süre sınırı yok.
- Çizim: bütün ekran, kalın yumuşatılmış çizgi, geri al.
- Altı pastel boya (kırmızı, sarı, mavi, yeşil, pembe, siyah): kapalı yere dokununca dolar, küçük boşluktan taşmaz. Mürekkep yemez, güç vermez; yalnız huyu ve takılan adı etkiler ("Kızgın Patates").
- "Bana bir tane ver": Terlik Nene, Demli (çay bardağı), Kıvırcık Patlıcan, Tek Çorap, Simit Rıza. Üstüne çizilir, boyanır; güçleri aynı şekil kuralından gelir. Tek başına oynarken rakip olurlar.
- İki kişi aynı cihazda sırayla oynar; biri çizerken ve seçerken diğeri görmez (perde ekranı).
- Maç sonunda kaydedilebilen poster.
- İki telefon: "Arkadaşına yolla". Bütün maç bağlantının içinde gider, sunucu ve hesap yok (ayrıntı `PLAN.md`).
- Boş çizim sayfasında "ne çizeyim" notu durur: göz, kol, bacağı oyun takar; şeklin ne işe yaradığı. İlk dokunuşta kapanır, `?` ile açılır. (2026-12-29)
- Vuruş sesleri gerçek kayıttır, kodla üretilmez. Müzik ve vuruş sesi ayrı ayrı açılıp kapanır, seçim hatırlanır. (2026-12-29)
- Dövüşü arkadan ve önden karalama seyirciler izler; vuran tarafın seyircisi coşar. (2026-12-29)
- Şimdilik yok: sunucu, puan tablosu, koleksiyon, boya bulaşması.

## Görünüm
Çocuk defterinden kaçmış pastel boya çizimleri: beyaz kâğıt, mavi defter çizgileri, taneli pastel boya dolgusu, elle çizilmiş eğri kenarlar. Mor, neon, parlama, gradyan, cam, yuvarlak kart ızgarası, emoji ve slogan yok. Yazı: Shantell Sans (`oyun/yazi`). Metinler kısa, sade, sevimli Türkçe. Kişisel ad ve bilgi repoya girmez.

## Dövüş dili (kullanıcı, 2026-12-28: "gerçek dövüşüyormuş gibi olsun")
- Kol ve yumruğu da oyun takar. Dövüşçüler gardda durur, ayak oyunu yapar; vuruş gövdeden değil yumruktan, tekmeden, omuzdan, tutuştan gelir.
- Her adım küçük bir dövüş sahnesidir: yoklama, karşılıklı bir iki darbe, belirleyici hareket, sonuç. Belirleyici hareketi açılan hamleler belirler.
- Her vuruş: gerilme, çok hızlı atış, temasta donma, darbenin geldiği yöne savrulma, toparlanma. Darbe alan her zaman vurulan yerinden tepki verir.
- Aynı hamle çifti maç içinde hep aynı görünmez; çeşit, girdiden belirli seçilir.
- Huy dövüşte görünür: her huyun gardı, bir büyük hareketi ve kısa lafları var (`koreografi.js`, `HUY_LAFLARI`). Yalnız görüntüdür.
- Temas donması ağırlığa göre: yoklama ~3, belirleyici 10-12 kare (60 fps).
- Çizgi film şiddeti: kan ve yara yok, toz, yıldız ve komik yüz var.

## Mimari
Derleme ve bağımlılık yok; düz ES modülleri. Yayınlanan klasör yalnız `oyun/`.
Çekirdek (DOM'suz, saf, testli):
- `sekil.js` ölçü ve şekil güçleri · `murekkep.js` mürekkep · `boya.js` dolgu · `dovus.js` kurallar · `ad.js` ad ve huy · `iskelet.js` göz/kalça yerleri, IK (defter sitesinin `scribble.js` dosyasından uyarlandı) · `koreografi.js` zamandan poza
- `paket.js` maçı bağlantıya çevirir, geleni sıkı doğrular, dökümden sıra ve skoru çıkarır
Arayüz:
- `kayit.js` süren linkli maçlar (localStorage; kapalıysa bellekte)
- `kadro.js` hazır karakterler · `cizim.js` çizim ekranı · `pastel.js` pastel boya dokusu · `sahne.js` pozu çizer · `seyirci.js` seyirciler · `ses.js` vuruş sesi ve müzik (olaydan ses; kayıtlar `oyun/ses`, kaynakları `KAYNAK.txt`) · `poster.js` · `ana.js` ekran akışı

### Değişmezler
- **Belirlilik:** `sekil`, `murekkep`, `dovus`, `ad` içinde yalnız + − × ÷, `Math.sqrt`, `Math.floor/round/min/max/abs` ve tamsayı tohumlu üreteç. `Math.random`, `Date`, `Math.sin/hypot/pow` yok (motorlar arasında son basamak oynar). Güçler 0-100 tam sayı, dövüş tam sayıyla hesaplanır. Oyuncu a ile b yer değişince sonuç aynalanır.
- **Poz = f(zaman):** koreografi durum tutmaz; `an(t)` aynı t için aynı pozu verir ve t'de süreklidir (ışınlanma yok). Görsel, sonucu asla değiştirmez.
- **Bağlantı sürümü:** `sekil`, `murekkep`, `boya`, `dovus`, `ad` ya da `kadro` içinde sonucu, adı veya hazır çizimi değiştiren her düzeltmede `paket.js` içindeki `SURUM` artırılır; yoksa iki telefon farklı sonuç görür.
- Hazır karaktere ya da belirli çizime özel güç yazılmaz.

### Veri
```
Resim = { cizgiler: [ [ [x,y], ... ], ... ], boyalar: [ {x, y, renk, n} ] }
```
Sayfa birimi: çizim ekranının kısa kenarı 250 birim, koordinatlar 0,1'e yuvarlanır ve bir daha yeniden yazılmaz. `n`: boya döküldüğünde var olan çizgi sayısı (dolgu yalnız ilk n çizgiyi duvar sayar). `renk`: kirmizi, sari, mavi, yesil, pembe, siyah. Kalem kalınlığı `KALEM = 6` birim.
Karakter boyu `S = max(genişlik, yükseklik, 100)`; dünyada karakter 100/S ile ölçeklenir.

### Arayüzler
```
sekil.js      KALEM, olcu(resim) -> {minX,minY,maxX,maxY,cx,cy,S}
              ozellikler(resim) -> {agirlik,boy,sivri,yuvarlak,hiz}  (0-100 tam sayı)
murekkep.js   HAK = 11, EK_HAK = 2 ; kullanilan(resim) -> toplam çizgi boyu / S
              ekle(cizgi, nokta, resim, {ekBoy}={}) -> bool   (hak biterse eklemez, false)
              ekBoy verilirse (ek çizgi turu) sınır yalnız bu çizgi için EK_HAK*ekBoy birim
boya.js       dolgu(resim, i) -> {x0,y0,hucre,en,boy,maske:Uint8Array} | null
              boyaDene(resim, x, y, renk) -> yeni boya kaydı | null (açık yer)
dovus.js      HAMLELER=['atil','celme','dur'], yener(a,b) -> 1|0|-1
              raunt(gucA, gucB, hamA, hamB) -> {adimlar, kazanan:'a'|'b'|null, bitis:'dustu'|'sayfa'|'berabere'}
              adim = {a,b,kazanan:'a'|'b'|null, itis, konum, sebep}   konum: + ise b kenara yakın
              botHamle(tohum, egilim) -> 3 hamle
ad.js         adTak(resim) -> {ad, huy}   huy: baskın boyadan (kizgin, neseli, dertli, kiskanc, asik, gizemli, boyasiz)
iskelet.js    iskelet(resim) -> karakter birimiyle (100/S, merkez 0,0) gövde ve bağlantı yerleri + parçaları birleştiren kaydırmalar
koreografi.js SAYFA=150 (yarı en), MASA=70
              dogus(isk, x, yon, t) , DOGUS_SURE ; bekle(isk, x, yon, t, huy)
              raundKur(raunt, iskA, iskB, {huyA, huyB}={}) -> {sure, an(t) -> {a:Poz, b:Poz, kamera, yaprak}, olaylar:[...]}
```
Dünya: x sağa, y aşağı; defter üstü y=0, masa y=MASA, defter x∈[-SAYFA,SAYFA]. a solda, b sağda.
```
Poz = { x, y, aci, sx, sy,                      gövde merkezi, dönüş (radyan), ezilme
        yon: 1|-1, goz: {ac:[0..1,0..1], bakX, bakY, tip:'acik'|'kapali'|'carpi'|'saskin'},
        bacak: [{kalca,diz,bilek,uc},{...}], kol: [{omuz,dirsek,el},{...}],  dünya koordinatı; kol[0] arka, kol[1] ön
        bacakOran: 0..1, topla: 0..1, hal }
kamera = { x, y, en }        en: ekrana sığacak dünya genişliği
yaprak = null | {u: 0..1, yon}   son: kimse düşmediyse çevrilen sayfa geride kalanı süpürür
olay   = { t, tur: 'kart'|'carpma'|'celme'|'blok'|'dusus'|'sayfa'|'bakisma', kim, x, y, guc, adim }
```

## Çalıştırma
- Aynı Wi-Fi'da: `python3 -m http.server 8777 -d oyun`
- Test (Windows PC'de): `python3 ~/.agents/skills/testler-windowsta/windowsta.py -- 'npm test'`
- Baştan sona tur ve ekran görüntüsü: `araclar/tur.mjs` (başsız Chrome, `ekran/` klasörüne yazar)
- Dövüşü kare kare görmek ve kare süresi: `araclar/serit.mjs` (`ekran/serit-*.jpg`; `--mac atil-celme --huy kizgin,asik`, belirleyici darbe 60 fps: `--yakin`)
- Safari motorunda (Mac, ~1 dk, sessiz): sunucu açıkken `mkdir -p ekran/webkit; DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer xcrun swiftc -swift-version 5 araclar/webkit-tur.swift -o /tmp/webkit-tur && /tmp/webkit-tur http://localhost:8777 ekran/webkit`
- `?hiz=8` dövüşü hızlandırır (yalnız deneme).
- `main`'e gönderilen `oyun/` değişikliği kendiliğinden yayına çıkar (`.github/workflows/yayin.yml`). Göndermeden önce kullanıcıya sor.
- Canlıyı denemek: `node araclar/tur.mjs --adres https://sushikiddo.github.io/karalama-guresi` (Windows'ta).

## Durum
- 2026-12-29: Çizim notu, seyirciler, gerçek vuruş sesleri ve müzik eklendi. Windows'ta 29 test ve 6 tarayıcı turu geçti; sesleri Astra dinledi. iPhone simülatörü yerine (9 GB indirme istenmedi) Mac'te WebKit'le dört iPhone boyunda oynandı; saydam düğmeler, kesilen eldiven, afişe binen ses düğmeleri düzeltildi. Yayına gönderilmedi, gerçek telefonda denenmedi.
- 2026-12-29: Yayında: https://sushikiddo.github.io/karalama-guresi/ . Linkle iki telefon, vurucu dövüş, huya göre laf ve hareket hazır. Canlı adreste 6 tarayıcı turu geçti; gerçek telefonda ve WhatsApp'ta denenmedi.
- 2026-12-28: Dövüş yenilendi (kollar, eldivenler: a kırmızı, b mavi; yumruk, tekme, blok, baş üstüne atış, aparkat, süpürme). Göz boyu kafanın genişliğinden gelir; topuz, kulak, ponpon kafa sayılmaz. Kullanıcının görüşü bekleniyor.
- 2026-12-28: 1. aşama (tek cihaz) hazır. Gerçek iPhone ve iPad'de denenmedi; "komik mi, çizmek rahat mı" sorusunun cevabı bekleniyor.
- Düz http'de iPhone paylaşma menüsü açılmaz; poster basılı tutularak kaydedilir. https'te Paylaş düğmesi çıkar.
- `ShantellSans.ttf` oyunun harflerine indirildi (102 KB). Yeni bir harf gerekirse listeye ekleyip tam yazıdan `araclar/yazi-kucult.py` ile yeniden üret.
- Sıradaki: kullanıcının gerçek telefonda ve WhatsApp'ta denemesi.
