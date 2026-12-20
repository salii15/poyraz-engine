# Poyraz Engine · Açık kaynak yol haritası

[Türkçe ana sayfa](README.tr.md) · [English roadmap](../../ROADMAP.md) · [Sürüm geçmişi](../../CHANGELOG.md)

![Poyraz yol haritası. Tarayıcıda düzenleme, cihazlar arası oyun, yapay zekâ desteği ve toplulukta paylaşım.](../assets/roadmap-tr.jpg)

**Hedef** bir oyunu bilgisayarda tasarlayıp telefonda oynayabilmek, tablette geliştirebilmek ve uyumlu bir başlıkta deneyebilmek. Oyunun sahibi isterse yapay zekâdan yardım alabilmeli ve ürettiği oyunu aynı platformdan toplulukla paylaşabilmeli.

Örneğin bir öğretmen “Bir adada iki kristal toplayıp mor kapıya ulaştığımız bir oyun yap” diyebilecek. Öğrencisi kristallerin yerini değiştirip oyunu telefonda deneyecek. Başka bir sınıf, izin verilen sürümden yararlanarak kendi bölümünü oluşturabilecek. Bugün [iki puanlık oyunu](README.tr.md) elle düzenleyip dosya olarak paylaşmak mümkün.

## Tamamlananlar

| Aşama | Depoda çalışan parçalar | İncele |
|---|---|---|
| 0.1 · Motor | WebGL 2, sabit zaman adımı, fizik, arazi, materyaller, ışık, araçlar ve hava koşulları | [Motor](../../packages/engine/src) · [Çalışma zamanı](../../packages/runtime/src) |
| 0.1 · Studio | Görsel sahne düzenleme, Blueprint, prefab, arayüz, çalışma alanları ve dışa aktarma | [Studio rehberi](../studio-guide.md) |
| 0.1 · Arcade | Yerel paket kütüphanesi, dokunmatik kontroller, Android ve iOS için Capacitor projeleri | [Oynatıcı](../../apps/client/src/player.tsx) |
| 0.2 · WebXR ve diller | AR ve VR oturumları, masaüstü önizlemesi, XR laboratuvarı ve altı dil seçeneği | [XR testleri](../../tests/xr.test.ts) · [Dil sistemi](../internationalization.md) |
| Açık geliştirme | MIT lisansı, katkı şablonları, otomatik testler, derleme ve kod analizi | [GitHub Actions](../../.github/workflows) |

Son eklemeler arasında [altı serbestlik dereceli uçuş modeli](../../packages/runtime/src/flight6dof.ts), [uçuş testleri](../../tests/flight6dof.test.ts), uçuş verilerini gösteren panel ve Studio için yeni İngilizce arayüz metinleri var.

## Sıradaki iş · Cihazlar arası doğrulama

- [x] [15 örneğin](../../examples/README.md) kaynak dosyası ve oyun paketi eşleşmesini otomatik olarak kontrol et.
- [x] Studio’da puan hedefini değiştir, oyunu dışa aktar, [dokunmatik ekran benzetiminde aç ve yeniden başlat](../../tests/first-game.spec.ts).
- [ ] Aynı paketi gerçek bir iPhone veya iPad, bir Android cihaz ve masaüstü tarayıcıda sonuna kadar oyna. Ekran döndürme, arka plana alma ve geri dönüşü kaydet.
- [ ] Yerel Android ve iOS uygulamalarında dosya seçimi ile çevrimdışı açılışı ayrı ayrı doğrula.
- [ ] İçe aktarma, dışa aktarma ve denetçi panellerindeki çeviri eksiklerini gider. Klavye ve dokunmatik erişimi kontrol et.

**Başarı ölçütü** aynı dosyayla iki puanlık oyunun her hedefte tamamlanıp yeniden açılabilmesi. [Cihaz sonucu paylaş](https://github.com/salii15/poyraz-engine/issues/new?template=device_report.yml).

## Planlanan aşamalar

Tarihler mevcut planın tahmini çalışma dönemleridir. Test sonuçlarına ve katkılara göre değişebilir.

| Hedef dönem | Yapılacaklar | Tamamlandığını nasıl anlayacağız? |
|---|---|---|
| 0.3 · 2027 ilk çeyrek | XR’da elle nesne tutma, konumsal ses, Blueprint olayları, bağımsız npm paketleri ve daha fazla dil | Depo dışındaki küçük bir proje, aynı nesneyle hem ekranda hem de uyumlu bir XR cihazında etkileşime girer. |
| 0.4 · 2027 ikinci çeyrek | WebGL 2’ye dönebilen WebGPU seçeneği, çok oyunculu odalar, ortak XR sahneleri ve isteğe bağlı kayıt eşitleme | Bilgisayarda başlayan oyun telefonda sürer. Çakışan çevrimdışı kayıtlar korunur. |
| 0.5 · 2027 üçüncü çeyrek | Eklenti araçları, oyun şablonları, isteğe bağlı yapay zekâ asistanı ve topluluk kütüphanesi | Üretici taslağı düzenleyip yayımlar. Başka bir oyuncu farklı cihazdan açar ve izin verilen bir sürümü kaynak göstererek uyarlar. |
| 1.0 · 2027 ikinci yarı | Kararlı API, eski paketleri açma ve dönüştürme, etkileşimli belgeler, cihaz bazında performans ölçümleri | Yeni bir katkıcı temiz kurulumdan sürüm oluşturur, eski bir projeyi taşır ve desteklenen cihazlarda aynı oyunu çalıştırır. |

## Yapay zekâ ve topluluk nasıl çalışacak?

1. Kullanıcı hazır bir şablon seçer veya oyun fikrini yazar. Bir sağlayıcıya veri gönderilecekse hangi verilerin kullanılacağını önceden görür.
2. Asistan nesneler, konumlar ve oyun kuralları önerir. Kullanıcı değişiklikleri önizler, düzenler veya geri alır. Elle üretim her zaman kullanılabilir kalır.
3. Studio sahneyi ve kazanma koşullarını doğrular. Kullanıcı oyunu test eder ve dosya olarak saklamaya ya da yayımlamaya kendisi karar verir.
4. Topluluk sayfası sürümü, kontrolleri, uyumlu cihazları, eser sahiplerini ve lisansı gösterir. Bildirim, inceleme ve yayından kaldırma araçları bulunur.
5. Düzenlemeye izin veren bir projeden üretilen yeni oyun, önceki sürümün bağlantısını ve atıfları korur.

Bu bölüm bir [tasarım önerisidir](../creator-platform.md). Şimdilik paylaşım dosya ve GitHub katkısı üzerinden yapılır. [Örnek ekleme rehberi](../share-a-game.md) · [Fikir öner](https://github.com/salii15/poyraz-engine/issues/new?template=feature_request.yml)
