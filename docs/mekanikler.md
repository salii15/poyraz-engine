# Poyraz Studio • Oyun mekanikleri

[Örnek projeyi indir](../examples/Sicrama-Vadisi.poyproj) ve Studio'daki klasör düğmesiyle aç. [Oyun paketi](../examples/Sicrama-Vadisi.poygame) doğrudan Poyraz Arcade ile açılır. GitHub dosya sayfasında **Download raw file** düğmesini kullan.

## Sıçrama Vadisi

Üç mavi taşı topla ve geçide git. Mantar oyuncuyu yukarı fırlatır. Yüksekten düşen kasayı itebilirsin. Editörde proje ilk açıldığında geçit seçilidir. **Özellikler → Davranış → Akışı düzenle** düğmesiyle aşağıdaki koşulu inceleyebilirsin.

![Geçidin puan koşulu ve iki sonuç dalı](blueprint.png)

## Görsel olaylar

1. Sahneden bir nesne seç. **Davranış → Olay akışı** ile basit kuralı düzenlenebilir bir şablona dönüştür. Uygula demeden kapatırsan değişiklikler iptal edilir.
2. Paletten bir olaya ve bir eyleme tıkla. Düğümleri başlıklarından sürükle. Çıkış noktasından bir giriş noktasına bağlantı çek. Bağlantıyı çift tıklayarak kaldır. Aynı çıkışı başka girişe bağlarsan eski bağlantı değişir.
3. Bir karar için **Puan yeterli mi?** ekle. Evet ve Hayır çıkışlarına farklı eylemler bağla. Örneğin Evet dalına Kazandır, Hayır dalına Mesaj göster ekle. Eşik, Dünya panelindeki hedef puandan bağımsızdır.
4. **Uygula** ve ardından **Oyna**. Akış etkin olduğunda nesneye ait basit eylemin yerine geçer. **Basit kural** düğmesi önceki kuralı geri getirir. Uygulanmış değişikliği ana araç çubuğundan geri alabilirsin.

| Başlangıç | Örnek sonuç |
| --- | --- |
| Oyun başladığında | Mesaj göster |
| Temas başladığında | Puan ekle → Nesneyi kaldır |
| Temas bittiğinde | Mesaj göster |
| Belirli aralıklarla | Yukarı it → Dinamik nesneyi belirli aralıklarla sektir |

Olaylar nesne başına tanımlıdır. Temas oyuncu ile seçilen nesne arasındadır. Oyuncunun kendi akışında başlangıç ve zamanlayıcı olayları kullanılabilir. Temas boyunca her karede yeni giriş üretilmez. Aynı koşulu tekrar denemek için alandan çıkıp geri gir. Döngü yerine zamanlayıcı kullan. Üst sınır nesne başına 48 düğüm ve 96 bağlantıdır. Değişkenler ve kullanıcının yazdığı betikler bu sürüme dahil değildir.

## Fizik

**Özellikler → Fizik** bölümünden sabit, dinamik veya tetikleyici gövde seç. Tetikleyici teması bildirir ve geçişe izin verir. Sabit gövde yerinde durur. Dinamik gövde yerçekimi ve itkiyle hareket eder. Zemin ve oyuncu ortak simülasyondadır. Yerçekimi Dünya panelinden ayarlanır.

Bir kasa ekle. Konum Y değerini 3, gövdeyi Dinamik, kütleyi 1,5 ve esnekliği 0,5 yap. Oynatınca kasanın yere düşüp sekmesini izle. Oyuncu yerdeyken Boşluk veya Zıpla düğmesiyle sıçrar. **Oyuncuyu zıplat** düğümü havadayken de düşey hızı değiştirebilir. **Yukarı it** nesnenin kendisine kütleye bağlı itki uygular.

Çarpıştırıcı kutu veya küredir. Ayrıntılı üçgen yüzeyleri takip etmez. Modeli döndürdüğünde kutu da başlangıç açısını alır. Sürekli döndür seçeneği görsel bir efekttir. Saniyede 60 oyun adımı ve her adımda iki fizik alt adımı kullanılır.

## Modeller

**Nesneler → Model aktar** düğmesinden GLB 2.0, FBX veya OBJ seç. Model ortalanır, tabanı zemine getirilir ve en uzun kenarı iki sahne birimine ölçeklenir. Boyutları Dönüşüm ve Fizik bölümlerinden değiştirebilirsin.

- GLB içindeki gömülü dokular desteklenir. [İskeletli karakterleri ve animasyonları](karakter.md) kullanabilirsin. Harici bağlantılar reddedilir. Draco veya KTX gibi özel çözücüler eklenmedi. OBJ geometri olarak yüklenir. MTL ve harici dokular içe aktarılmaz.
- Dosya başına 8 MiB, 200.000 üçgen ve 500 parça sınırı var. Sahnede en fazla 20 model örneği ve toplam 120 nesne kullanılabilir. Bir modeli çoğaltınca dosya verisi paylaşılır.
- Modeller paket içine Base64 olarak gömülür. Başlık dahil paket sınırı 24 MiB. Model içeren taslaklarda IndexedDB kullanılır. Başka cihaza götürmek için Kaydet ile .poyproj indir.

## Materyaller

[PBR dokuları, shader seçenekleri ve zemin ışık haritaları](render.md) motor 4 ile birlikte kullanılabilir.

![Kaya üzerinde metal materyal](material.png)

**Görünüm → Materyal** bölümünde Mat, Metal, Parlak, Kristal ve Neon ayarları bulunur. Metaliklik, pürüzlülük, opaklık, ışıma rengi ve gücü canlı değişir. Tel kafes geometrinin ağını görünür yapar. Tek renk seçeneği köşe renklerini devre dışı bırakır. Gömülü doku haritaları korunur. Ayarlar nesne üzerindeki standart PBR yüzeylere birlikte uygulanır. Özel geçit gölgelendiricisi ayrı çalışır. Materyali sıfırla, yüzey ayarlarını geri yükler.

## Teknik doğrulama

- [Açık arazi](arazi.md) kullanan oyunlar motor 6, diğer oyunlar motor 5 biçiminde paketlenir. Poyraz Arcade önceki sürümlerin paketlerini de okur.
- `node scripts/mechanics.mjs` örneği üretir ve iki formatta da okuma doğrulaması yapar.
- `pnpm test`, `pnpm build` ve `pnpm test:e2e` ile birim ve tarayıcı testlerini çalıştır.
- `pnpm mobile:sync` ve `node scripts/check-mobile.mjs` iki mobil kabuktaki web dosyalarını karşılaştırıp Chromium ile [mobil örneği](mobile-mechanics.png) açar. Fiziksel cihaz ve mağaza doğrulaması ayrıca gerekir.
