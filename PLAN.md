# Plan: iki telefon ve daha okunur dövüş (2026-12-29)

Dal: `iki-telefon`. Yayın ve GitHub'a gönderme yok; ikisi de kullanıcıya sorulur.

## 1. Linkle iki telefon, sunucusuz
Oyun belirli: aynı girdi her cihazda aynı sonucu verir. Bu yüzden bağlantı yalnız girdileri taşır; ad, güç, sonuç ve skor alan tarafta yeniden hesaplanır, bağlantıdan asla okunmaz.

**Akış.** a = meydan okuyan (solda), b = arkadaşı (sağda).
1. a çizer, üç hamle seçer, bağlantıyı yollar.
2. b açar: defterden koparılmış, katlanmış bir kâğıt görür (derste elden ele dolaşan not). Açınca a'nın karalaması ayaklanır. b çizer, hamle seçer, 1. raundu izler.
3. Maç bitmediyse b sıradaki raundun kendi payını hazırlar: raundu kaybettiyse bir çizgi ekler, üç hamle seçer, bağlantıyı yollar.
4. a açar: önce kaçırdığı raundu izler, kaybeden kendisiyse çizgisini ekler, hamlesini seçer, yeni raundu izler. Sıra böyle gider gelir.
5. Maçı bitiren raundu ilk gören taraf posteri görür ve "Sonucu yolla" ile son bağlantıyı atar; öbürü son raundu ve posteri izler.

Yani her bağlantı = bütün maç dökümü + yollayanın sıradaki raunt için gizli payı. Alıcının cihazında kayıt olmasa da maç sürer (Safari kaydı 7 günde silebilir).

**Döküm** (`mac`):
`{ id, a: Cizim, b: Cizim|null, rauntlar: [{ a: hamle3, b: hamle3, ek: cizgi|null }], bekleyen: { taraf, hamle: hamle3, ek: cizgi|null } | null }`
`ek`: o raunttan önce, önceki raundu kaybedenin eklediği çizgi.

**Kurallar**
- Çizim yollanmadan önce sadeleştirilir ve paketin ızgarasına oturtulur; iki taraf da bu hâli kullanır. `coz(paketle(mac))` birebir aynı dökümü verir.
- Hedef: sıradan bir çizimde bağlantı en çok ~1200 karakter, en kötü maç 4000'i geçmez.
- Hamleler bağlantıda düz okunmaz (karıştırılır). Gerçek gizlilik değildir, arkadaş oyunu için yeter.
- Bozuk, kesik, eski sürüm ya da kurala uymayan bağlantı (mürekkep, nokta sayısı, sınır dışı koordinat, imkânsız sıra) oyunu bozmaz; sade bir ileti gösterir.
- Aynı bağlantı ikinci kez açılırsa verilmiş cevap değiştirilemez, bekleme ekranı ve aynı cevap bağlantısı çıkar. Kendi bağlantısını açan bekleme ekranını görür.
- Süren maçlar tarayıcıda saklanır, girişten devam edilir. Saklama kapalıysa da oyun yürür.

## 2. Dövüş
- Temas donması darbeye göre: yoklama ~3 kare, orta ~6, belirleyici 10-12 (60 fps). Belirleyici darbeden önce okunur bir gerilme pozu.
- Huy dövüşte görünür: boyadan gelen huy gardı, aradaki oyunu ve sevinci değiştirir. Yalnız görüntü; güç ve sonuç değişmez. Belirli karaktere özel hareket yazılmaz.

## 3. Yazı dosyası
`ShantellSans.ttf` yalnız kullanılan harflere iner (Türkçe tam), hedef 150 KB altı.

## Bitiş
- `npm test` geçer; `tur.mjs` eski modları ve iki ayrı tarayıcı bağlamında bütün bir linkli maçı hatasız oynar, iki taraf aynı skoru görür.
- Ardışık karelerde her darbede vuran ve vurulan okunur.
- Gerçek telefonda denenmesi kullanıcıya kalır.
