# Poyraz Studio · Dünya tasarımı

[Örnek proje](../examples/Rock-Valley.poyproj) · [Oyun paketi](../examples/Rock-Valley.poygame)

[Mobil oynatıcı ekranı](rock-valley-mobile.png) · [Masaüstü editör ekranı](river-valley.png)

## İlk rota

1. **Hazır sahneler** içinden **Nehir Vadisi** seçip **Projeyi aç** düğmesine basın. Mevcut projenizde çalışmak için **Dünya** sekmesindeki **Açık araziye dönüştür** seçeneği de kullanılabilir. Dönüşüm düz zemin lightmap'ini kaldırır. Kıyı Tatbikatı kendi yol ve araç sistemini kullanır.
2. **Arazi tasarımı** modunda **Spline araçları** panelini açın. **+ Mağara** seçin ve asfalt boyunca üç noktaya tıklayın. Sarı tutamaçları sürükleyin. **Bitir** ile kameraya dönün. Sağ tuşla kaydırabilir, tekerlekle yakınlaşabilirsiniz. Telefonda alttaki **Özellikler** düğmesiyle paneli kapatıp tuvale dokunun.
3. **Sahne düzeni** modunda **Gezgin** nesnesini seçin. **Blueprint** panelinde akış şablonlarından **Tünel bildirimi** seçip mesajı düzenleyin. Akış şablonu seçili nesnenin mevcut düğümlerini değiştirir. Uygulamadan çıkarsanız değişmez.
4. **Oyun arayüzü** modunda sayaç, renk, boyut ve ipucu tasarlayın. Önizleme sahnenin üzerinde gösterilir. **Oyna** ile son yerleşimi deneyin. Puan konumu değiştiğinde duraklatma ve çıkış düğmeleri diğer tarafa taşınır. Özel ipucu hedef puana kadar gösterilir. Blueprint mesajları ipuçları kapalıyken de görünür.
5. **Kaydet** ile düzenlenebilir `.poyproj` dosyasını alın. **Dışa aktar** ile `.poygame` oluşturun. Dosyayı web veya mobil oynatıcıda **Oyun dosyası** alanından açın. Yeni arazi ve arayüz verileri için Motor 7 sürümünü kullanın. Paket üst sınırı 24 MiB.

## Modlar ve hazır sahneler

Masaüstünde üst sıranın sağından standart, geniş görünüm ve geniş denetçi yerleşimleri seçilebilir. Yerleşim bu tarayıcıda hatırlanır. Arayüz düzenleyicisi puan ve görev göstergelerini yönetir. Genel amaçlı bileşen veya menü tasarımcısı içermez.

| Hazır sahne | İçerik |
| --- | --- |
| Dağ Tüneli | Dik yamaçlar, alçalan geçit ve açık uçlu kaya kemeri |
| Mercan Denizi | Ada profili, gün batımı ve dalgalı deniz |
| Gece Göğü | Ay ışığı, parlama ve asfalt rota |
| Nehir Vadisi | Yol, nehir yatağı ve kapalı göl kıyısı |
| Kaya Vadisi | İndirilebilir örnekte tünel, nehir, yol, göl, Blueprint mesajı ve özel HUD |

**Atmosfer** modunda açık hava, gün batımı veya geceyi deneyin. Gökyüzü seçimi HDR arka planını kapatır. **Arazi tasarımı → Deniz ve kıyı** altında deniz seviyesi ve dalga boyutu bağımsızdır. Ada profili prosedürel kaynağa uygulanır.

## Yükseklik ve yüzey

**Heightmap** bölümünde 2–2048 piksel boyutunda PNG, JPG veya WebP yükleyin. Tarayıcı bunları 8 bit parlaklığa dönüştürür. Tam 16 bit hassasiyet için başlıksız, kare, işaretsiz little-endian `.r16` veya `.raw` kullanın. Örneğin 1024 × 1024 harita 2.097.152 bayt tutar. Kaynak tüm haritaya yayılır. Beyaz yüksekliği, taban kotunu ve dikey yönü ayarlayın. Yükseklik haritasını kaldırınca prosedürel taban geri gelir. Önceden fırçayla kaydedilmiş mutlak yükseklikler korunur. Bunları silmek için **Geri yükle** fırçasını kullanın.

**PBR yüzeyler** altında bir katman seçin ve malzeme bölümünü açın. Albedo, normal, AO, pürüzlülük ve metaliklik için PNG, JPG veya WebP kullanın. Birleşik ORM haritasının kırmızı kanalı AO, yeşili pürüzlülük, mavisi metalikliktir. Ayrı haritalar ilgili kanalı değiştirir. Aynı PNG içeriği paket içinde tek kopya tutulur. Kaynak kenarı en fazla 2048 piksel, yükleme 12 MiB ve dönüştürülen tek PNG 6 MiB ile sınırlıdır. GPU için dört katman üç doku dizisine yerleşir. Mobilde ve düşük bütçede 256, diğer profillerde 512 piksel kullanılır.

## Eğriler, çarpışma ve olaylar

- Yol, nehir ve mağara iki noktadan itibaren, göl üç noktadan itibaren oluşur. Sınır arazi başına 24 eğri ve eğri başına 64 noktadır. Geniş ve yumuşak dönüşler kullanın. Kendi üzerinden geçen kıyılar ve çok keskin virajlar yüzeylerin kesişmesine neden olabilir.
- Bir noktanın kotu yerleştirildiği anda alınır. **Kot farkı** tüm eğriyi taşır. Gölün seviyesi ilk noktadan alınır. Nehri kaynaktan ağıza doğru çizin. Akış görseldir. Su seviyesi çözümü, yüzme ve kaldırma kuvveti yoktur.
- Yol zemini düzler. Nehir ve göl tabanı oyulur. Mağara tabanı girişten itibaren alçalır. Kaya örtüsü, yan duvarlar ve tavan için yaklaşık çarpışma kutuları eklenir. Sistem tek yükseklik yüzeyinde geçitler içindir. Serbest hacim kazma ve katlı mağara ağları desteklenmez. Örtüşen eğrilerde iç bölgede son eklenen eğri önceliklidir.
- **Blueprint** içine yola, suya ve mağaraya giriş ve çıkış olayları bağlanabilir. Aynı tür bölgeden ayrılmadan yeniden olay üretilmez. Su kontrolü oyuncunun ayak seviyesine bakar. **Yolda otomatik koş**, **Su uyarısı** ve **Tünel bildirimi** başlangıç akışlarıdır.
- Eğriyi düzenlemek fırça verilerini değiştirmez. Etkilenen eski ve yeni alanlardaki zemin parçaları yeniden üretilir. Mini haritada yollar açık sarı, mağaralar mor ve su mavi görünür. Fizik zemini ile görsel zemin aynı yükseklik işlevini kullanır. Uzak ayrıntı düzeylerinde dar yüzeylerde sapmalar olabilir.

## Doğrulama

`node scripts/build-valley.mjs` örneği yeniden üretir. `pnpm build`, `pnpm test` ve `pnpm test:e2e` ile doğrulayın. Mobil dosyaları `pnpm mobile:sync` ile yenileyin. `node scripts/check-mobile.mjs` kopyaların eşleşmesini ve dokunmatik Chromium oynatıcısını denetler. Fiziksel cihaz performansı ve mağaza dağıtımı ayrıca doğrulanmalıdır.
