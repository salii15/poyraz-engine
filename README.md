# Poyraz Arcade · Three.js oyun platformu

**Poyraz Studio** ile oyun tasarlayın. **Poyraz Engine** aynı paketi web, iOS ve Android üzerinde çalıştırır. Oyunları açmak ve cihazda saklamak için **Poyraz Arcade** kullanın.

**Aşama 69–72** · [Prefablar, Blueprint sınıfları ve bağlı sahneler](docs/prefablar.md)

**Aşama 65–68** · [İçerik tarayıcısı, projeler arası paylaşım ve editör sekmeleri](docs/icerik-tarayicisi.md)

**Aşama 61–64** · [Panelleri taşıma, boyutlandırma ve çalışma düzenlerini kaydetme](docs/calisma-duzenleri.md)

**Aşama 58–60** · [Studio kullanımı ve kısayollar](docs/studio-kullanim.md) · [Sahne kütüphanesi](docs/studio-sahneler.jpg)

**Aşama 54–57** · [Güverte editörü ve iniş eğitimi](docs/poyraz-07.md) · [Studio projesi](examples/Poyraz-07.poyproj) · [Arcade paketi](examples/Poyraz-07.poygame)

![Poyraz 07 düzenleyicisi](docs/guverte-studio.jpg)

**Aşama 50–53** · [Poyraz 07 uçuş demosu, kontroller ve görsel hedef analizi](docs/poyraz-07.md) · [Yerel sunucuda oyna](http://localhost:5173/?carrier) · [Ekonomik profil](http://localhost:5173/?carrier&eco)

![Poyraz 07 uçuş güvertesi](docs/poyraz07-guverte.jpg)

**Aşama 45–49** · [İkonlar, HUD, sahne kurucu, gemi, hava ve ses](docs/fener-bogazi.md) · [Fener Boğazı projesi](examples/Fener-Bogazi.poyproj) · [Oyun paketi](examples/Fener-Bogazi.poygame)

![Fener Boğazı’nda fırtına](docs/firtina.png)

**Aşama 40–44** · [Dinamik hava, doğa ve araç simülasyonu](docs/hava-ve-araclar.md) · [Dağ Sürüşü](examples/Dag-Surusu.poygame) · [Uçuş Okulu](examples/Ucus-Okulu.poygame) · [Açık Deniz](examples/Acik-Deniz.poygame)

![Dağ Sürüşü parkurunda yağmur ve ıslak asfalt](docs/yagmurlu-surus.png)

**Aşama 34–39** · [Sürükle bırak arayüz, Blueprint bağlantıları ve erozyon](docs/ui-ve-erozyon.md) · [Kuzey Sırtı projesi](examples/Kuzey-Sirti.poyproj) · [Oyun paketi](examples/Kuzey-Sirti.poygame)

![Poyraz Studio arayüz tasarımcısı](docs/kuzey-tasarim.png)

**Aşama 28–33** · [Heightmap, spline, mağara ve Studio modları](docs/dunya-tasarimi.md) · [Kaya Vadisi projesi](examples/Kaya-Vadisi.poyproj) · [Oyun paketi](examples/Kaya-Vadisi.poygame)

![Poyraz Studio içinde Nehir Vadisi](docs/nehir-vadisi.png)

**Aşama 23–27** · [Arazi atölyesi, PBR boyama ve otomatik dağıtım](docs/arazi.md) · [Çam Geçidi projesi](examples/Cam-Gecidi.poyproj) · [Oyun paketi](examples/Cam-Gecidi.poygame)

![Arazi düzenleme ve mini harita](docs/arazi.png)

**Aşama 19–22** · [HDRI, SSAO, SSR, volumetrik sis, CSM ve mobil profiller](docs/grafikler.md) · [Sinematik Kıyı projesi](examples/Sinematik-Kiyi.poyproj) · [Oyun paketi](examples/Sinematik-Kiyi.poygame)

![Sinematik Kıyı, web oynatıcısından](docs/sinematik-kiyi.png)

**Aşama 16–18** · [PBR, shader, LOD, gölge vekili ve lightmap rehberi](docs/render.md) · [Çelik Vadisi projesi](examples/Celik-Vadisi.poyproj) · [Oyun paketi](examples/Celik-Vadisi.poygame)

![Kıyı sahnesinde asfalt ve bazalt](docs/kiyi-pbr.png)

**Aşama 11–15** · [Karakterler, Blueprint, kıyı ve sürüş](docs/karakter.md) · [Kıyı Tatbikatı projesi](examples/Kiyi-Tatbikati.poyproj) · [Oyun paketi](examples/Kiyi-Tatbikati.poygame)

![Kıyı Tatbikatı](docs/kiyi.png)

**Aşama 10** · [Görsel olay akışları, fizik, modeller ve materyaller](docs/mekanikler.md) · [Sıçrama Vadisi projesi](examples/Sicrama-Vadisi.poyproj) · [Oyun paketi](examples/Sicrama-Vadisi.poygame)

![Olay akışı](docs/blueprint.png)

**Aşama 05** · [Kodsuz editör ve oynatıcı rehberi](docs/studio.md) · [Örnek proje ve paketler](examples)

Node.js 24+ ve pnpm 10.4.1 ile kök dizinde `pnpm install --frozen-lockfile`, ardından `pnpm dev` çalıştırın. Kök adres editörü, `/?player` Poyraz Arcade'i, `/?land` Çam Geçidi'ni, `/?cinema` Sinematik Kıyı'yı, `/?demo` Fener Adası sahnesini sunar.

![Studio](docs/studio.png)

**Aşama 01 · Motor temeli** — [Kurulum ve teknik rehber](docs/gelistirme.md) · [Masaüstü](docs/masaustu.png) · [Dikey telefon](docs/telefon.png) · [Yatay telefon](docs/yatay.png)

İlk aşamanın teknik kaydı ve aşağıdaki ürün planı, henüz uygulanmamış hedefleri de kapsar.

---

Ürün ve teknik mimari planı · 18 Aralık 2026 · Taslak 0.1

## 1. Tek kütüphane, her cihazda devam

Oyuncu masaüstünde bir bölümü bitirir. Telefonda aynı hesaba girince ana ekranda oyunun kapağını, ulaştığı bölümü ve “Devam et” düğmesini görür.

Tarayıcı (4. bölüm bitti) → Bulut (Kayıt onaylandı) → Telefon (Eksik içerik iner) → Devam et (5. bölüm açılır)

### Oyuncunun gördüğü sistem

**Keşfet**  
Web adresi ile iOS ve Android uygulamaları aynı kataloğu gösterir. Her oyunun paylaşılabilir bir bağlantısı, boyutu, yaş bilgisi ve çevrimdışı oynama durumu vardır.

**Oyna**  
İlk oynanabilir bölüm için gereken dosyalar yüklenir. Oyuncu kalan dosyaların tamamını isterse “Çevrimdışı indir” ile cihaza alır.

**Kütüphanem**  
Hesap, favoriler ve son ilerleme cihazlar arasında taşınır. “Bu cihazda” bölümü yalnızca yerel indirmeleri ve kullanılan alanı gösterir.

**Devam et**  
İlerleme önce cihaza kaydedilir. Sunucu onayından sonra diğer cihazlar bu noktayı görebilir. Çevrimdışı ilerleme, bağlantı geri gelene kadar bekler.

### İlk sürümde neyi kanıtlıyoruz?

**İki farklı oyun**  
Önce kısa bölümlü bir 3B bulmaca, ardından yatay ekranda oynanan bir sürüş oyunu. Birincisi kayıt ve indirmeyi, ikincisi sürekli kontrolü ve performansı sınar.

**Ürün sınırı**  
İlk oyunları kendi ekibimiz üretir. Tek oyunculu, ücretsiz pilotta hesap isteğe bağlıdır. Gerçek zamanlı çok oyunculu mod, ödeme ve dış geliştirici yayını sonraki kararlar arasındadır.

**Başarı ölçütü**  
Oyuncu bilgisayardan telefona, ardından tekrar bilgisayara geçtiğinde son eşitlenmiş kontrol noktasından ilerleyebilir. Bir oyunu cihazdan kaldırdığında kaydı korunur.


## 2. Oyun, motor ve platform

Three.js görüntüleme katmanını sağlar. Kendi motorumuz tüm oyunların ortak işlerini üstlenir. Platform, hangi oyunun ve hangi kaydın açılacağını belirler.

- **Cihazlar** — Masaüstü ve mobil web  /  iOS  /  Android
- **Platform** — Katalog  ·  oturum  ·  indirme  ·  kayıt  ·  cihaz bağlantıları
- **Oyun modülleri** — Bulmaca  /  Sürüş  /  Yeni oyunlar
- **Ortak motor** — Oyun döngüsü  ·  girdi  ·  ses  ·  sahne  ·  kaynak yönetimi
- **Three.js** — WebGL 2  ·  kamera  ·  materyal  ·  animasyon  ·  modeller

### Önerilen teknoloji seçimi

**Ortak proje**  
TypeScript ve pnpm workspaces ile tek depo. React ve Vite ile katalog ve menüler. Oyun döngüsü React dışında çalışır. Her oyun ayrı bir modüldür.

**Web ve mobil**  
Web için kurulabilir PWA, mağazalar için Capacitor tabanlı uygulama öneriyorum. Depolama, geri tuşu ve arka plana geçiş cihaz katmanında yönetilir. [6, 8]

**Sunucu**  
Başlangıçta tek Node.js / Fastify servisi, yönetilen kimlik hizmeti ve PostgreSQL. Hesap, katalog, favoriler ve kayıtlar API üzerinden yönetilir. Büyük dosyaları CDN sunar.

**Yönetim**  
İlk katalog sürüm kontrollü bir dosyadan üretilir. Yayın süreci dosyaları doğrular, uyumlu istemcileri belirler ve sorunlu bir sürümü dağıtımdan çekebilir.

**Temel ayrım**  
Motor çevrimdışı çalışabilmeli. Bir oyun, platformun sağladığı arayüzlerden kendi kaydına ve dosyalarına ulaşır. Giriş belirteçleri, cihaz izinleri ve diğer oyunların kayıtları oyun koduna verilmez.


## 3. Bir oyun nasıl üretilecek?

Yeni bir oyun için hazır proje şablonu, örnek sahne, giriş eşlemeleri ve kayıt testleri sağlanır. Geliştirici oyun kurallarına, görsel dünyaya ve bölümlere odaklanır.

Şablon (Oyun kimliği) → Geliştirme (Sahne ve kurallar) → Doğrulama (Test ve paket) → Katalog (Uyumlu sürüm)

### Motorun ilk sürümü

**Oyun döngüsü**  
Aynı anda tek oyun çalışır. Simülasyon sabit zaman adımıyla ilerler. Arka planda döngü ve ses durur. Dönüşte zamanlayıcı sıfırlanır.

**Girdi**  
Oyun “dön”, “gaz ver”, “seç” gibi eylemleri dinler. Her oyun dokunma, fare ve klavye eşlemelerini tanımlar. Ekran oranı, yön değişimi ve güvenli alanlar ortak katmanda yönetilir.

**Görüntü ve ses**  
WebGL 2 desteği açılışta sınanır. Cihaza göre çözünürlük, gölge ve efekt kalitesi ayarlanır. GLB modelleri ve sesler ihtiyaç anında yüklenir. Ortak fizik modülü ikinci oyunla değerlendirilir. [4]

**Kaynak ömrü**  
Oyundan çıkınca olay dinleyicileri ve sesler kapatılır. Artık kullanılmayan geometri, doku ve materyaller GPU belleğinden silinir. [5]

### Her oyunun uyguladığı arayüz

**Başlatma**  
load(ctx) gerekli kaynakları alır. start(save) yeni oyunu veya doğrulanmış kaydı açar. ctx yalnızca o oyun için tanımlı işlevleri içerir.

**Oynanış**  
update(dt, actions) kuralları ilerletir. render(alpha) sahneyi çizer. pause() ve resume() duraklatmayı yönetir.

**Kayıt ve çıkış**  
snapshot() küçük bir veri nesnesi döndürür. migrate(save) eski kaydı dönüştürür. dispose() oyunun kaynaklarını bırakır.

**Motorun sınırını ikinci oyun belirler**  
İlk oyunla ortak döngüyü ve kayıt akışını kurarız. İkinci oyun eklenirken tekrar eden kodu motora taşırız. Görsel editörü ve kapsamlı fizik sistemini ihtiyaç ortaya çıkana kadar erteleriz.


## 4. Oyunlar tek tek nasıl indirilir?

Her oyun sürümü için bir paket tanımı hazırlanır. Platform cihazı kontrol eder ve inecek dosyaların toplam boyutunu gösterir.

### Aynı katalog, iki teslim yöntemi

**Web**  
Oyun kodu ve ilk bölüm gerektiğinde yüklenir. Çevrimdışı kullanım için Service Worker, platformu ve seçilen oyunu Cache API ile saklar. Kayıtlar IndexedDB içinde tutulur. [7, 8]

**iOS ve Android**  
Pilot oyunların mantığı ve ortak motor mağaza paketinde gelir. Modeller, sesler ve bölüm verileri oyun seçilince uygulamanın özel alanına iner. Mobilde yeni oyun kodu için mağaza güncellemesi planlanır.

**Boyut ve büyüme**  
Her sürümde yeni oyun kodunun uygulamaya kaç MB eklediğini ölçeriz. Katalog büyürken HTML5 mini oyun dağıtımını mağaza koşullarıyla yeniden değerlendiririz. [1, 2, 3]

### Örnek paket tanımı

**Kimlik ve uyum**  
gameId, gameVersion, minRuntime, saveSchema, desteklenen kontroller, ekran yönü, yaş bilgisi ve çevrimdışı oynanabilirlik.

**Dosya listesi**  
Her dosya için sürümlü adres, bayt boyutu, SHA-256 özeti ve ait olduğu grup tanımlanır. Gruplar başlangıç içeriği, sonraki bölümler ve isteğe bağlı yüksek kaliteli dosyalardır.

1  Kontrol (Sürüm ve alan) → 2  İndir (Geçici alana) → 3  Doğrula (Boyut ve özet) → 4  Etkinleştir (Tek işlemle)

**Kesinti ve hata**  
İndirme yarıda kalırsa doğrulanmış dosyalar korunur. Yeni paket tamamlanana kadar eski sürüm açılır. Yetersiz alanda oyuncu hangi oyunu kaldıracağına karar verir.

**Web depolaması için sınır**  
Tarayıcı verileri kota veya temizlik nedeniyle silinebilir. “Çevrimdışı hazır” işaretini dosyaları kontrol ettikten sonra gösteririz. Hesapsız ve henüz eşitlenmemiş kayıtlar bu durumda kaybolabilir. [7]


## 5. Kayıt kaybını nasıl önleriz?

İlk sürümde oyunlar son güvenli kontrol noktasına döner. Bulmacada hamle dizisini, sürüşte son kontrol kapısını ve kalan süreyi saklayabiliriz. Kayıt ayrıntısını her oyun tanımlar.

Oyun (Kontrol noktası) → Cihaz (Yerel kayıt) → Sunucu (Sürüm denetimi) → Diğer cihaz (Devam et)

### Hesap ve eşitleme kuralları

**Misafir oyuncu**  
Giriş yapmadan oynar. Cihazlar arası geçiş için hesap açar veya giriş yapar. Yerel ilerlemeyi hesaba aktarırken mevcut bulut kaydını görür ve gerekirse iki kayıttan birini seçer.

**Yerel kayıt**  
Her kontrol noktasında kayıt ve gönderim kuyruğu aynı yerel işlemde güncellenir. Bağlantı varsa hemen yüklenir. Arka plana geçişte ek kayıt denenir. Çıkış olayına tek başına güvenilmez.

**Bulut kaydı**  
Anahtar kullanıcı, oyun ve kayıt yuvasından oluşur. Sunucu hesabı oturumdan alır. İstemci son bildiği revizyonu, benzersiz işlem kimliğini, kayıt şemasını ve oyun verisini gönderir.

**Sürüm denetimi**  
Beklenen revizyon doğruysa sunucu atomik olarak yeni revizyonu yazar. Aynı istek tekrarlanırsa önceki sonuç döner. Yeni cihaz oyunu açmadan önce son onaylı kaydı kontrol eder.

**Çevrimdışı oyun**  
“Bu cihazda kaydedildi” ve “Buluta kaydedildi” ayrı durumlardır. İnternet gelince kuyruk sırayla gönderilir. Oturum değişirse bekleyen kayıt başka hesaba gönderilmez.

**Eski oyun sürümü**  
Yeni şema eski istemcide açılamıyorsa güncelleme istenir. Kayıt dönüşümü bir kopyada denenir. Başarısızlıkta eski kayıt saklanır ve boş kayıtla üzerine yazılmaz.

**Örnek çakışma  /  İki cihaz da 12. kayıttan başladı**  
Oyuncu çevrimdışı telefonunda 6. bölüme gelir. Bilgisayarda 5. bölümde farklı ödüller kazanıp 13. kaydı oluşturur. Telefon bağlanınca otomatik yazma durur. Oyuncu iki özeti görür, birini seçer. Diğer kayıt kurtarma için saklanır.


## 6. İlk çalışan sürüme giden yol

Her aşama bir demoyla biter. İlk cihaz testinden sonra ekip kapasitesine, ölçümlere ve oyunların içerik ihtiyacına göre takvim çıkarılır.

### Geliştirme sırası ve kabul ölçütleri

**01   Cihaz testi**  
Aynı Three.js sahnesini web, iOS ve Android’de çalıştır. Gerçek cihazda dokunma, ses, yerel model yükleme ve arka plandan dönüşü doğrula. iOS için macOS ve Xcode hazırla. [9]

**02   İlk oyun**  
Katalogdan küçük bir 3B bulmacayı aç. Birkaç hamle yap, uygulamayı kapat ve geri dön. Uçak modunda önceden indirilen bölüm aynı hamlelerle açılmalı.

**03   Hesap**  
Webde başla, telefonda devam et, tekrar webde aç. İnternet kesintisi, yinelenen istek, farklı hesap, eski kayıt ve iki cihazın çakışması otomatik testlere girsin.

**04   İkinci oyun**  
Sürüş oyununu aynı şablonla ekle. İndirmeyi kesip sürdür, eski pakete dön ve bir oyunu kaldır. Diğer oyun ve iki kayıt da korunmalı.

**05   Pilot**  
Web, iOS ve Android’de kapalı pilot başlat. Kullanıcılarla kayıt, indirme ve erişilebilirliği test et. Mağaza inceleme paketini hazırla.

### Pilot için önerilen ölçüm hedefleri

**Akıcılık**  
Orta sınıf telefonda 15 dakika boyunca karelerin %95’i 33,3 ms içinde çizilsin. On oyun değişiminde kaynak sayısı sürekli artmamalı.

**Açılış**  
Bulmacanın ilk indirmesi en fazla 5 MB olsun. 10 Mbps bağlantıda ilk açılış için 8 saniye, indirilen oyunu açmak için 3 saniye hedefle.

**Güvenilirlik**  
İyi bağlantıda ikinci cihaz son onaylı kaydı 5 saniye içinde göstersin. Çakışma ve kesinti senaryolarında sessiz veri kaybı sıfır olmalı.

**Test matrisi**  
En az bir eski ve bir yeni iPhone, giriş ve orta seviye Android telefonlar, masaüstünde Chrome, Edge, Safari ve Firefox. Bunlar pilot hedefleri. Desteklenecek en düşük sürümler ölçümle belirlenecek.


## 7. Mağazaya çıkmadan önce

İlk dağıtım modeli, ekibin ürettiği ve uygulamayla birlikte gönderilen oyun kodunu esas alır. Mağaza kabulü incelemeye bağlıdır. Yeni bir dağıtım modeli için kurallar tekrar kontrol edilir.

### Yayın kontrol listesi

**Apple**  
4.2 kapsamında cihazda çalışan indirme yöneticisi, çevrimdışı kütüphane ve kayıt kurtarma işlevlerini göster. İlk açılışta gerekli ek indirme varsa boyutu bildir ve oyuncudan onay al. Kod güncellemelerinde 2.5.2’yi gözet. [1]

**Uzaktan oyun**  
Apple 4.7, HTML5 ve JavaScript mini oyunlarını koşullarla kapsar. Bu modele geçmeden katalog ve evrensel bağlantıları, yaş denetimini, içerik bildirme, filtreleme ve engellemeyi, veri onaylarını, ödeme ve yerel API sınırlarını doğrula. [1]

**Google Play**  
Katalogdaki her oyun politikalara tabidir. Ayrı uygulama kurulumu sunma. WebView için yorumlanan kod istisnasını uygulamanın kendisini mağaza dışında güncellemek için kullanma. [2, 3]

**Hesap ve veriler**  
Hesap silmeyi uygulamadan ve webden erişilebilir kıl. Saklama sürelerini, yedeklerin silinmesini ve veri beyanlarını belirle. Destek ekibine kayıt kurtarma ve hatalı sürümü durdurma süreci ver. [1, 10]

### Kararları etkileyen resmî belgeler

1. [Apple  •  App Review Guidelines, 2.5.2, 4.2, 4.7 ve 5.1](https://developer.apple.com/app-store/review/guidelines/)
2. [Google Play  •  Policy Coverage](https://support.google.com/googleplay/android-developer/answer/10146128?hl=en)
3. [Google Play  •  Developer Program Policy, Device and Network Abuse](https://support.google.com/googleplay/android-developer/answer/18977446?rd=1)
4. [Three.js  •  WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html)
5. [Three.js  •  How to dispose of objects](https://threejs.org/manual/pages/how-to-dispose-of-objects.html)
6. [Capacitor  •  Cross-platform Native Runtime for Web Apps](https://capacitorjs.com/docs)
7. [MDN  •  Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)
8. [MDN  •  PWA caching](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Caching)
9. [Apple  •  Xcode SDK and system requirements](https://developer.apple.com/xcode/system-requirements/)
10. [Google Play  •  App account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en-en)
