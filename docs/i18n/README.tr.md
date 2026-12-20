<div align="center">

![Poyraz Engine kapak çizimi, tel kafesten yükselen kıyı ve deniz feneri](../assets/poyraz-engine.jpg)

**Tarayıcıda çalışan açık kaynaklı 3B oyun motoru, görsel editör ve oyun oynatıcı.**

[English](../../README.md) · **Türkçe** · [Español](README.es.md)

[15 örnek oyun](../../examples/README.md) · [Yol haritası](ROADMAP.tr.md) · [Katkı rehberi](../../CONTRIBUTING.md) · [MIT lisansı](../../LICENSE)

</div>

Poyraz Studio’da bir sahne kurabilir, oyun kurallarını görsel olarak düzenleyebilir ve oyunu Poyraz Arcade’de açılabilen bir dosyaya dönüştürebilirsin. Düzenlenebilir kaynağı da paylaşırsan arkadaşın kendi sürümünü oluşturabilir. Bu işlemler için hesap veya yapay zekâ hizmeti gerekmiyor.

| Studio’da düzenle | Arcade’de oyna |
|:---:|:---:|
| ![Çam Geçidi'nin arazi araçları ve orman yolu](../assets/pine-studio.jpg) | ![Çam Geçidi'nde dokunmatik kol ile ilerleyen gezgin](../assets/pine-touch.jpg) |
| [Çam Geçidi projesi](../../examples/Pine-Pass.poyproj) | [Oynanabilir paket](../../examples/Pine-Pass.poygame) |
| ![Poyraz 07 güverte editörü](../assets/ship-studio.jpg) | ![Dokunmatik kalkış düğmesi ve uçak gemisi](../assets/flight-touch.jpg) |
| [Poyraz 07 projesi](../../examples/Poyraz-07.poyproj) | [Oynanabilir paket](../../examples/Poyraz-07.poygame) |

*Kapak bir konsept çizimidir. Tablodaki görüntüler çalışan projeden alındı. Sağ sütunda tarayıcının dokunmatik ekran benzetimi kullanıldı.*

## Kurulum

Node.js 24 veya üzeri, pnpm 10.4.1 ve WebGL 2 destekli bir tarayıcı kullan.

```sh
git clone https://github.com/salii15/poyraz-engine.git
cd poyraz-engine
pnpm install --frozen-lockfile
pnpm dev
```

[Studio](http://localhost:5173/?lang=tr) · [Arcade](http://localhost:5173/?player&lang=tr) · [Çam Geçidi](http://localhost:5173/?land&lang=tr) · [Sinematik Kıyı](http://localhost:5173/?cinema&lang=tr) · [Uçak gemisi](http://localhost:5173/?carrier) · [XR laboratuvarı](http://localhost:5173/?xr&lang=tr)

Vite farklı bir port verirse bağlantılarda o portu kullan. Dil menüsünde altı seçenek var. Bazı panellerde İngilizce etiketler, örnek dosyalarında Türkçe adlar görebilirsin.

## İlk oyunun · İki puanlık hazine avı

1. Studio’da **Proje aç** klasör simgesinden [Crystal-Valley.poyproj](../../examples/Crystal-Valley.poyproj) dosyasını seç ve **Open Project** ile onayla. Proje adı **Kristal Vadisi** olarak görünür.
2. Sağ panelde **World & XR → Game Settings → Target score** alanını bul. Değeri 5’ten 2’ye indirip Enter’a bas. Oyunu başlat, W A S D ile ilerle, iki puan topla ve mor geçide ulaş.
3. **Kaydet** ile düzenlenebilir `.poyproj` dosyasını sakla. **Dışa aktar → Download Package** ile `.poygame` dosyasını indir.
4. Arcade’de **Oyun paketi aç** düğmesiyle kendi dosyanı seç. Sol üstte **0 / 2** görmelisin. Oyundan çıkıp sayfayı yenilediğinde yerel depolama açıksa paket kütüphaneden tekrar açılır.

![Hedefi iki puana indirilen Kristal Vadisi](../assets/score-touch.jpg)

Oyun dosyasını paylaşmak için karşı tarafa `.poygame` gönder. Düzenlemeye izin veriyorsan proje dosyasını ve kullanım koşullarını da ekle. Tarayıcı verileri silinebilir. Kaynağı ayrıca yedekle.

## Bugün ve gelecek

**Bugün** Three.js ve TypeScript tabanlı motorda arazi, fizik, hava, araçlar, materyaller, görsel Blueprint akışları, prefab’lar ve arayüz araçları var. Android ve iOS için Capacitor projeleri mevcut. WebXR oturumları cihaz ve tarayıcı desteğine bağlı. [Platform tablosu](../platforms.md) fiziksel test bekleyen alanları gösteriyor.

**Hedefimiz** bilgisayarda, telefonda, tablette ve uyumlu başlıklarda aynı oyunlara tek bir platformdan erişmek. İsteyen kullanıcı oyun fikrini yapay zekâya anlatabilecek, önerilen sahneyi düzenleyip test edecek ve kendi onayıyla toplulukta yayımlayabilecek. Lisans izin verdiğinde başkaları da kaynağı belirterek oyundan yeni bir sürüm üretebilecek. Bu özellikler [yol haritasında](ROADMAP.tr.md).

## Türkçe teknik rehberler

- [Studio ve kısayollar](../studio-guide.md) · [Panel düzenleri](../workspace-layouts.md) · [İçerik tarayıcısı](../content-browser.md)
- [Oyun mekanikleri](../mechanics.md) · [Prefab sınıfları](../prefabs.md) · [Karakterler](../characters.md) · [Arayüz ve erozyon](../ui-and-erosion.md)
- [Arazi](../terrain.md) · [Dünya tasarımı](../world-design.md) · [Materyaller ve ışık](../render.md) · [Grafik profilleri](../graphics.md)
- [Hava ve araçlar](../weather-and-vehicles.md) · [Fener Boğazı](../lighthouse-strait.md) · [Poyraz 07](../poyraz-07.md)
- [Motor ve mobil kurulum](../development.md) · [İngilizce WebXR rehberi](../xr-ar-vr.md) · [TypeScript örnekleri](../examples.md)

## Nasıl katkı verebilirsin?

[Bir cihaz sonucu bildir](https://github.com/salii15/poyraz-engine/issues/new?template=device_report.yml), [oyun örneği ekle](../share-a-game.md), [çevirileri geliştir](../internationalization.md) veya [özellik öner](https://github.com/salii15/poyraz-engine/issues/new?template=feature_request.yml). Yerel kontroller için `pnpm test` ve `pnpm build` çalıştır. Güvenlik bulguları için [özel bildirim yolunu](../../SECURITY.md) kullan.
