# PBR, LOD ve ışık haritaları

[Çelik Vadisi projesini](../examples/Celik-Vadisi.poyproj) Studio'da aç. İlk çelik kasada **Nesneye odaklan** düğmesine bas. **Görünüm → Materyal** bölümünde iki kasanın paylaştığı üç PNG'yi incele. Kayalarda bazalt, geçitte beton, çitlerde fırçalı çelik kullanılıyor. [Oynanabilir sürüm](../examples/Celik-Vadisi.poygame) aynı dosya verilerini ve 22 sabit nesnenin zemin haritasını içerir. [Mobil web önizlemesinde](celik-telefon.png) çelik yüzeylerin ve gölgelerin nasıl göründüğünü inceleyebilirsin.

![Kıyı sahnesindeki ıslak asfalt ve bazalt](kiyi-pbr.png)

## Materyal oluşturma

**Özellikler → Görünüm → Materyal** altından Standart PBR, Beton, Fırçalı çelik, Bazalt veya Islak asfalt seç. Yüzey detayı prosedürel desenin etkisini ayarlar. Islaklık yüzeyin rengini koyulaştırır ve pürüzlülüğü düşürür. Kıyı şablonunda yol ve kayalar da bu shader sistemini kullanır.

| Yuva | İçerik | Yorum |
|---|---|---|
| Albedo, Işıma | Renk | sRGB. Albedo köşe renginin yerine geçer. |
| Normal | Teğet uzayı | Doğrusal veri. Normal gücüyle kabartmayı ayarla. |
| Pürüz, Metal, AO | Ayrı gri tonlu haritalar | Doğrusal veri. Tekil harita aynı işlevdeki ORM kanalından önce gelir. |
| ORM | Kırmızı AO, yeşil pürüzlülük, mavi metaliklik | Tek dokuyu üç özellik paylaşır. Pürüz ve metal kaydırıcıları çarpandır. |
| Lightmap | Harici, doğrusal RGB aydınlatma | UV0 veya tüm parçalarında ikinci UV seti olan modellerde UV1. Doku tekrarı bu haritayı etkilemez. |

Kanal düzeni [Three.js MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html) ve [Texture](https://threejs.org/docs/pages/Texture.html) üzerine kurulu. Modelin tüm standart yüzeylerine birlikte uygulanır. UV'si olmayan model için basit bir düzlemsel izdüşüm üretilir. Harici ışık haritası için çakışmayan UV adalarını modelleme yazılımında hazırlamak gerekir.

Doku eklemek için ilgili yuvaya tıkla. PNG, JPG veya WebP seç. Girdi en fazla 12 MiB ve 2048 × 2048 piksel olmalı. PNG olarak kodlanmış tek doku 6 MiB, doku sayısı 64 ile sınırlı. Proje ve oyun dosyasının üst sınırı 24 MiB. Aynı doku verisi proje içinde bir defa saklanır. Materyali sıfırla ile modelin kaynak haritalarına dönebilirsin. Motor 5, 1–4 sürümlerinin oyun paketlerini de açar. [Grafik ayarları](grafikler.md) ile HDRI ışığını ve efektleri düzenleyebilirsin.

## Performansı karşılaştırma

Üst araç çubuğundaki nabız simgesi **Performans** panelini açar. Kamera ve gölge geçişlerinin üçgen ve çizim sayılarını, seçili nesnenin üç LOD bütçesini ve etkin seviyeyi gösterir. **Vekilleri göster** seçeneği nesne vekillerini turkuaz renkle işaretler.

- **Dünya → Render bütçesi** altında LOD sistemi ile otomatik vekilleri aynı kamera konumunda açıp kapat. Detay çarpanı arttığında yüksek ayrıntı daha uzun korunur.
- Nesnenin **LOD** alanında otomatik seçimi veya sabit bir seviyeyi kullan. [meshoptimizer](https://meshoptimizer.org/) ile başlangıçta indeks tamponları üretilir. Orta ve düşük seviyelerde hedef yaklaşık %53 ve %24 üçgendir. Hata sınırı, küçük parçalar ve UV dikişleri nedeniyle gerçek sayı daha yüksek olabilir. Kopyalanan indeksler aynı UV, renk, normal ve iskelet verisini kullanır. Kaynak modelin indirme boyutu değişmez.
- Otomatik seçim ekrandaki tahmini boyuta bağlıdır. Geçiş sınırları yaklaşık %20 ve %7'dir. Yaklaşma ve uzaklaşma eşikleri farklıdır. Kıyı bitki ve kayaları ayrıca 28 metrelik bölümlere ayrılır. Uzaktaki otlar gizlenir.
- Nesnenin **Gölge** alanında asıl modeli, kutuyu, oval vekili veya kapalı seçeneğini kullan. Açık kemerler ve ince parçalar için asıl model daha doğru gölge verir. Otomatik vekiller kapatıldığında elle seçilmiş vekiller korunur. Oyun kamerası vekilleri çizmez.

![Render analizi ve hesaplanan zemin haritası](lightmap.png)

## Zemin lightmap

**Dünya → Zemin lightmap → Lightmap üret** ile güneş doğrultusunda statik üçgenlerin zemin izdüşümünü ve yumuşatılmış temas kararmasını hesapla. Çözünürlüğü seç, Gölge yoğunluğu ayarını değiştir veya karşılaştırmak için Haritayı kullan seçimini kaldır. PNG dışa aktarımında kırmızı doğrudan ışığın, yeşil dolaylı yayınık ışığın ve mavi dolaylı yansımanın kalan payını taşır. Bu özel harita, nesnelere yüklenen RGB lightmap'ten farklı bir kodlama kullanır.

Sabit, opak ve hareket etmeyen sahne nesneleri ile kıyıdaki gözetleme kuleleri hesaba katılır. Bu nesneler harita etkinken canlı gölge geçişinden çıkar. Bu nedenle gölgeleri hareketli karakterin üzerine düşmez. Karakterler, araçlar, animasyonlu modeller, toplanabilir nesneler ve davranış grafiği olan nesneler canlı kalır. Zemin hesabı düz oyun alanına yöneliktir. Tam sahne ışık sıçraması veya otomatik UV atlası üretmez.

Bir sabit nesnenin konumu, boyutu, görünürlüğü veya ışık değiştiğinde geçersiz harita uygulanmaz. **Yeniden hesapla** ile güncelle. Eski ve kapalı haritalar oyun paketinden çıkarılır.

## Ölçüm kaydı

Kristal Vadisi, sabit başlangıç kamerası, 1200 × 760 Chromium ve yazılım tabanlı WebGL. Değerler geometri gönderimidir. Donanım süresi veya FPS kazancı bu sayılardan çıkarılamaz.

| Ayar | Kamera üçgeni | Canlı gölge üçgeni |
|---|---:|---:|
| LOD ve otomatik vekiller kapalı | 33.672 | 33.572 |
| LOD ve otomatik vekiller açık | 32.002 | 3.808 |
| Aynı ayarlar ve 512 × 512 zemin haritası | 32.002 | 312 |

Otomatik vekiller düz ada zemininin birleşik çim ve uzak bulut geometrisini de gölge geçişinden çıkarır. Bu sahnedeki azalmanın büyük bölümü buradan gelir. Farklı sahneleri kendi kameraları ve hedef cihazlarıyla ölç.

`pnpm build` sonrası `pnpm exec playwright test tests/budget.spec.ts tests/lightmap.spec.ts tests/pbr.spec.ts` ile karşılaştırmayı tekrarlayabilirsin. Örnek projeyi yeniden üretmek için yerel editör 5173 numaralı portta çalışırken `node scripts/pbr-example.mjs` komutunu kullan. Bu komut Çelik Vadisi örnek dosyalarını yeniden yazar.
