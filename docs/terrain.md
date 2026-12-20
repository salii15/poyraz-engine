# Arazi atölyesi

[Çam Geçidi projesi](../examples/Pine-Pass.poyproj) · [Oyun paketi](../examples/Pine-Pass.poygame) · [Mobil önizleme](terrain-mobile.png)

![Poyraz Studio açık arazi düzenleme araçları](terrain.png)

## İlk patikanızı oluşturun

1. [Studio](http://127.0.0.1:5173/) içinde **Hazır sahneler → Çam Geçidi → Projeyi aç** yolunu izleyin. Mevcut bir ada sahnesi için **Dünya → Açık araziye dönüştür** düğmesiyle düz bir zemin oluşturabilirsiniz. Dönüştürme nesneleri korur, varsa düz zemin lightmap'ini kaldırır. Bu işlemi geri alabilirsiniz. Kıyı Tatbikatı ayrı bir yol ve deniz sistemi kullanır.
2. **Arazi** sekmesinde **Yükselt** seçiliyken zemine tıklayın veya sürükleyin. Sarı halka fırçanın etki alanını gösterir. Sağ tuşla sürükleyerek kamerayı kaydırın. **Kaydır** ve **Döndür** araçları dokunmatik ekranda da çalışır. Yaklaşmak için tekerleği veya Döndür modunda iki parmağı kullanın.
3. **Düzleştir** ile parkurun başlayacağı yüksekliğe dokunun ve yolu takip edin. **Yumuşat** ile dik kenarları törpüleyin. **Geri yükle** yalnızca yüksekliği, **Boyayı sil** yalnızca malzeme karışımını otomatik hâline döndürür. Her sürükleme tek bir geri alma adımıdır.
4. **PBR yüzeyler → Toprak** seçin. Yarıçapı 2–3 metreye indirin ve yola renk verin. Yüzeyin altındaki malzeme ayarlarından albedo, pürüzlülük, kabartma ve doku tekrarını değiştirin. Parametreler o katmanın bütün kullanımlarını etkiler.
5. **Otomatik dağıtım** bölümünde ağaç, çimen ve kaya yoğunluklarını, en yüksek eğimi ve boyut çarpanını ayarlayın. Kamp alanı açmak için **Temizle** fırçasıyla ağaçları, çimi ve kayaları seyreltin. **Geri ekle** dağıtımın tekrar yapılmasına izin verir. **Yeniden dağıt** yalnızca yerleşim tohumunu değiştirir. Ağaç ve kaya fiziği açıldığında gövdeler kutu, kayalar küre vekilleri kullanır. Çimlerin çarpışması yoktur.
6. Mini haritadaki bir noktaya tıklayarak uzak bir bölgeye geçin. Mor nokta kamera merkezini, açık renk çerçeveler düzenlenmiş parçaları gösterir. Odak düğmesi kamerayı merkeze döndürür. **Dünya ayarları** altında 256, 1024 veya 2048 metre kenar uzunluğu seçin. Dışarıda nesne veya düzenleme bırakabilecek küçültme seçenekleri kapalıdır.
7. **Oyna** ile parkuru deneyin. **Kaydet** ile düzenlenebilir projeyi, **Dışa aktar** ile oynatıcı paketini alın. [Çam Geçidi'ni oynayın](http://127.0.0.1:5173/?land). Kıvrılan patikayı takip edip üç kristali toplayın ve mor geçide ulaşın.

## Büyük dünyalarda detay ve kayıt

- Zemin birer metre aralıklı bir yükseklik alanıdır. Mağara ve çıkıntı gibi üst üste gelen yüzeyler için ayrı modeller gerekir. Temel şekil tohum ve yer şekilleri ayarından üretilir. Fırça yüksekliği santimetre hassasiyetiyle kaydedilir.
- 32 × 32 metrelik parçalarda yükseklik, boya ve dağıtım maskesi ayrı saklanır. Değişmeyen parçalar düzenleme geçmişinde paylaşılır. Otomatik doğa öğeleri sahne ağacındaki 120 nesne kotasını kullanmaz. Kaynak sahne, katmanlar ve dağıtım kuralları pakete girer. Tüm ağaçların dönüşümlerini kaydetmeye gerek kalmaz. Proje ve oyun dosyalarının 24 MiB sınırı devam eder.
- Dört prosedürel yüzeyin ağırlıkları her noktada karışır. Varsayılan dağılım eğim, yükseklik ve patikaya göre belirlenir. PBR katmanları malzeme parametreleri ve ortak bir yüzey detay dokusu kullanır. Bu panelde özel harita dosyası içe aktarma yoktur.
- Kamera uzaklığına göre 1, 2, 4 veya 8 metrelik örnekleme aralıkları kullanılır. Komşu parçalarda ince kenarlar kaba kenara bağlanır. Hareketli cisimlere yakın fizik parçaları kamera konumundan bağımsız olarak tam çözünürlüktedir. Pencere dışına çıkan geometri ve örnek tamponları serbest bırakılır.
- Ağaç, çimen ve kayalar parça ve türe göre toplu çizilir. Uzakta basit ağaç geometrisi kullanılır. Çimen, kaya ve dinamik gölgelerin mesafeleri kısaltılır. Tasarruf profilinde ağaç modeli sadeleşir ve çimenler seyrelir. Çarpışma konumları kaliteyle değişmez.
- **Performans** paneli etkin parça, zemin üçgeni ve doğa örneği sayılarını gösterir. Bunlar bellekteki çalışma alanını tanımlar. Kamera ve gölge çizimleri ayrıca ölçülür.

## Tekrarlanabilir kontrol

`pnpm test` içindeki arazi testi, Çam Geçidi'ni 2048 metre genişlikte ve kamera merkezdeyken oluşturur. Haritanın toplam 4096 parçası vardır.

| Profil | Etkin parça | Zemin üçgeni | Doğa örneği |
| --- | ---: | ---: | ---: |
| Dengeli | 121 | 35.072 | 7.674 |
| Tasarruf | 49 | 29.696 | 2.884 |

Bu sayılar aynı konum ve tohum için geometri sayımıdır. Donanım FPS ölçümü değildir. Test ayrıca kamerayı başka bir bölgeye taşıyıp geri getirir, birleşim yüksekliklerini ve kaynakların bırakılmasını denetler. Oyun simülasyonunda karakter bir parça sınırını geçerek üç kristalle parkuru tamamlar.

`pnpm build` ve `pnpm exec playwright test tests/land.spec.ts` ile fırça, geri alma, dışa aktarma ve oynatmayı sınayın. `pnpm mobile:sync` ve `node scripts/check-mobile.mjs` Android ve iOS projelerine kopyalanan web kaynaklarını karşılaştırır ve Chromium'da mobil paketi açar. Ekran görüntüleri yazılımsal WebGL ile alındı. Fiziksel cihaz testi ayrıca gerekir.

Açık arazi paketleri motor 6 gerektirir. Önceki sahneler motor 5 biçiminde dışa aktarılır. Oynatıcı önceki 1–5 paketlerini de okuyabilir.
