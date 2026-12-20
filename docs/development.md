# Motor temeli · 0.1

> Bu sayfa ilk aşamanın kaydıdır. Güncel çalışma akışı için [Studio rehberine](studio.md) bakın. Fener Adası artık `/?demo` yolundadır.

Fener Adası, farklı cihazlarda aynı oyun modülünü sınamak için hazırlanmış bir teknik demodur. Poyraz ve `dev.poyraz.lab` geçici isimlerdir. Mağaza kaydı, imzalama ve canlı servis yoktur.

![Fener Adası, masaüstü tarayıcı](desktop.png)

[Telefon görünümü](phone.png) · [Yatay görünüm](landscape.png) · [Ürün planı](../README.md)

## Yerelde çalıştırma

Kök dizinde Node.js 24 veya üzeri ve pnpm 10.4.1 kullanın. Windows PowerShell komut dosyalarını engelliyorsa `pnpm.cmd` çalışır. Sahneyi yerel HTTP sunucusu üzerinden açın.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

| Komut | İşlev |
| --- | --- |
| `pnpm check` | TypeScript tip kontrolü |
| `pnpm test` | Sabit saat, askıdan dönüş ve paylaşılan kaynakların temizlenmesi |
| `pnpm build` | Tip kontrolü ve dağıtıma hazır `apps/client/dist` çıktısı |
| `pnpm preview` | Son web derlemesinin yerel önizlemesi |
| `pnpm exec playwright install chromium --only-shell` | Tarayıcı testleri için ilk kurulum |
| `pnpm test:e2e` | Son web derlemesini 4174 portunda çalıştırıp Chromium ile sınar. Önce `pnpm build` gerekir. |
| `pnpm model` | Ada geometrisini yerel kaynak betiğinden yeniden üretir ve `games/island/assets/island.glb` dosyasını yeniler |
| `pnpm mobile:sync` | Web derlemesi, Android eşitlemesi ve iOS hazırlığı |

## Paket sınırları

- **packages/engine** · Three.js ve Web API'lerini kullanır. React, hesap, oyun kuralları veya ada modelini bilmez. Her Engine örneği bir sahne, kamera sahibi bir oyun modülü ve bir çizim alanı ile çalışır. Çizim döngüsü React dışındadır.
- **games/island** · Kamerayı, adayı, su gölgelendiricisini, tekneyi, kuşları, feneri, ses üretimini ve eylem adlarını belirler. Model GLB dosyasına gömülü geometri ve malzemeler kullanır. Haricî doku yolu gerektirmez.
- **apps/client** · React ekranı, performans göstergeleri ve cihaz projeleri burada bulunur. Şimdilik doğrudan örnek modülü başlatır. Çoklu katalog ve modül seçimi sonraki aşamadadır.
- **scripts** · GLB üretimi ve işletim sistemine göre iOS hazırlığı. Oyun çalışırken Node.js gerekmez.
- **tests** · Node birim testleri ve üretim çıktısını açan Playwright senaryoları.

## İkinci modülü ekleme

1. `games/` altında benzersiz adla bir workspace paketi oluşturun. Bağımlılıklara `@platform/engine: workspace:*` ve diğer paketlerle aynı Three.js sürümünü ekleyin. İstemciye de yeni paketi ekleyip bağımlılıkları kurun.
2. [GameModule](../packages/engine/src/index.ts) arayüzünü uygulayın. [Island](../games/island/src/index.ts) çalışan örnektir. Kamera ile tuş-eylem eşlemelerini modül oluşturur.
3. `load(ctx)` içinde kaynakları yükleyin ve nesneleri `ctx.scene` içine ekleyin. Uzun işlemlerde `ctx.signal` ile iptali izleyin. Ardından `start()` başlangıç durumunu kurar. Bu aşamada kalıcı kayıt sözleşmesi henüz yoktur.
4. `update(dt, input)` her 1/60 saniyelik adımda çalışır. Bir kare en fazla beş güncelleme yapar. Hareket ve yakınlaştırma farkları ilk adımda tüketilir. `render(alpha)` içindeki 0–1 aralığı iki simülasyon adımı arasındaki görsel geçiş içindir. WebGL çizimini motor yapar.
5. `resize(aspect)` ile projeksiyonu uyarlayın. Düşük kalite gölgeleri kapatır. Otomatik mod piksel sayısını ekran boyutuna göre sınırlar. Sürekli FPS ölçümüne dayalı dinamik kalite değişimi henüz yoktur.
6. Modüle özel zamanlayıcıları ve sahne dışı kaynakları `dispose()` içinde temizleyin. Motor sahneye bağlı geometriyi, malzemeleri ve doğrudan malzeme alanlarındaki dokuları bir kez bırakır. Özel shader dokuları ve render hedeflerinden modül sorumludur.
7. İstemcide önceki motorun `dispose()` metodunu çağırın, yeni oyun örneğini yeni Engine oturumuna verip `start()` çağırın. Test sahnesine özel saat ve kamera kontrollerini yeni modüle göre değiştirin. Ortak motorun oyun paketlerine bağımlı olmasını önleyin.

## Cihaz doğrulaması

`pnpm mobile:sync` Android projesini eşitler. Windows ve Linux üzerinde iOS için web dosyalarını kopyalar. macOS üzerinde Swift paket bağlantıları da oluşturularak tam eşitleme yapılır. Windows ortamında SwiftPM için sembolik bağlantı oluşturma denemesi EPERM hatası verdi.

- Android için Android SDK 37 ve Java 21 araç zinciriyle `apps/client/android` projesini açın. Derleme komutu bu klasörde `gradlew.bat assembleDebug` şeklindedir.
- iOS için macOS'ta bağımlılıkları yeniden kurup `pnpm mobile:sync` çalıştırın. Xcode ile `apps/client/ios/App/App.xcodeproj` dosyasını açın ve cihaz imzalamasını yapılandırın.
- Web tarayıcısı, WKWebView ve Android WebView için WebGL 2 gereklidir. Otomatik kontroller Chromium'da yapıldı. Görsellerdeki FPS değerleri test ortamına aittir. Gerçek cihaz ölçümü, APK ve IPA doğrulaması bekliyor.

| Gerçek cihazda yapılacak kontrol | Beklenen sonuç |
| --- | --- |
| Mobil uygulamayı uçak modunda başlatma | Yerel GLB dosyasıyla ada yüklenir |
| Yön değiştirme ve iki parmakla yakınlaştırma | Kadraj yenilenir, dokunma sayfayı kaydırmaz |
| Sesi açma ve ekranı kilitleme | Ses ve simülasyon durur. Dönüşte zaman sıçraması olmaz |
| Elle duraklatıp uygulamadan ayrılma | Geri gelince duraklama korunur |
| Düşük kalite ile 15 dakika oynatma | FPS, çözünürlük, ısınma ve pil tüketimi cihaz modeliyle birlikte kaydedilir |

İlk sonraki geliştirme, bölümlü bulmaca modülüyle yerel kayıt ve yeniden açma akışını sınamaktır. Bulut kayıtları, kimlik doğrulama, indirilebilir oyun kataloğu ve tarayıcıda çevrimdışı açılış henüz uygulanmadı.
