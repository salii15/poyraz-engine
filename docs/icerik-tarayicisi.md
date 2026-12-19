# Poyraz Studio’da içerik yönetimi

Alt panelden **İçerik** sekmesini aç. Telefonda önce **Nesneler**’e, sonra klasör simgesine dokun.

![Proje klasörleri, varlık kartları ve seçili Blueprint](icerik-tarayicisi.jpg)

## İlk klasörünü oluştur

1. **Yeni klasör** ile bir klasör aç. İçindeyken aynı komutla alt klasör ekleyebilirsin. Üstteki yoldan geri dön.
2. **İçe aktar** ile bir GLB, FBX, OBJ, PNG, JPEG, WebP veya `.poyasset` dosyası seç. Bilgisayardan doğrudan klasörün üzerine de bırakabilirsin.
3. **Sahnedekiler** listesinden bir nesneyi klasöre sürükle. Seçili nesnenin yalnızca materyalini veya mevcut Blueprint’ini saklamak için hedef klasörde **Seçilenden oluştur** menüsünü kullan.
4. Karttaki yıldız varlığı **Favoriler** görünümüne ekler. **Proje** tüm klasörlerdeki varlıkları gösterir. Adla ara veya tür filtresini kullan.

Bir kartı çift tıklayarak veya **Önizle** ile büyüt. 3B önizlemeyi sürükleyerek döndür. Klasörleri sol ağaçta sürükleyerek taşı. Bir klasörü silmeden önce içini boşalt.

## Sahneye ekle veya seçime uygula

| Varlık | Bırakılacak yer | Dokunmatik alternatif |
| --- | --- | --- |
| Nesne veya model | 3B görünümde bir konum | **Sahneye ekle** |
| Materyal veya Blueprint | 3B nesne veya sahne listesindeki satırı | Hedefi seç, **Seçime uygula** |
| Doku | Nesnenin veya satırının üzerine, albedo olarak | Hedefi seç, **Seçime uygula** |
| Kayıtlı varlık | Sol ağaçtaki klasör | **Klasöre taşı** menüsü |

Ortak bir ana nesneye bağlanmak için [Prefab ve Blueprint sınıflarını](prefablar.md) kullan. Standart nesne, materyal ve Blueprint kartları bağımsız kopyalar oluşturur. Kütüphanedeki materyali değiştirirsen önceki kopyalar aynı kalır. Sahneye yeni sürümü vermek için tekrar uygula. Animasyon kullanan bir Blueprint için hedefte ilgili klip bulunmalıdır.

## Projeler arasında taşı

- **Aynı tarayıcı profili ve site** içinde varlığı seçip **Paylaş**’a bas. Başka bir projede **Ortak raf → Projeye kopyala** komutunu kullan. Raftaki kopya kaynak projeden bağımsızdır. Site verilerini silersen raf da silinir.
- **Başka cihaz veya tarayıcı** için indirme simgesiyle `.poyasset` dosyası al. Hedef projede **İçe aktar** ile aç. Paket varlığın kullandığı model ve dokuları içerir. Otomatik bulut eşitlemesi yoktur.
- **Projenin tamamı** için `.poyproj` dosyası klasörleri, favorileri ve varlıkları korur. Oyun paketine yalnızca oyunda kullanılan model ve dokular girer.

## Sekmelerle çalış

![Kasa ve Kristal için bağımsız editör sekmeleri ve PBR önizlemesi](icerik-sekmeler.jpg)

Sahnedeki nesneyi seçip **Blueprint** veya denetçideki **Materyal editörü** düğmesine bas. Diğer editörü üst çubuktan aç. Kayıtlı bir Blueprint veya materyalin kendi kopyasını değiştirmek için kartını seçip **Sekmede düzenle**’yi kullan.

Materyal sekmesinde **PBR haritaları** altında kanalı seçip **İçerikten doku seç** menüsünü aç. Menü projeye doku kartı eklediğinde görünür. Aynı dokuyu birden fazla kanala bağlayabilirsin.

- **Sahne** veya **Esc** taslağı açık tutarak sahneye döner. Başka bir nesne için yeni bir sekme açabilirsin.
- **Uygula** veya **Ctrl + S** (Mac’te **⌘ + S**) etkin sekmedeki geçerli taslağı projeye işler ve sekmeyi kapatır.
- **×** taslağı siler. Uygulanmamış değişiklikler sayfa yenilendiğinde veya başka bir projeye geçildiğinde kaybolur.
