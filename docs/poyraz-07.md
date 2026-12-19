# Poyraz 07 · Güverte uçuşu

Poyraz Arcade’de **Poyraz 07 · Güverte uçuşu** seçeneğini açın. Geliştirme sunucusunda [doğrudan uçuşa](http://localhost:5173/?carrier) veya [düşük maliyetli görünüme](http://localhost:5173/?carrier&eco) geçebilirsiniz. Bu sürüm Arcade’e gömülü bir Three.js demosudur. Studio’nun .poyproj ve .poygame düzenleme akışında taşıyıcı sahnesi bulunmuyor. Harici varlık indirme gerektirmez.

![Güverte kamerası](poyraz07-guverte.jpg)

## İlk uçuş

**Kalkış** ile mancınık hızlanmasını başlatın. İlk birkaç saniye kumanda vermeden yükselin. **Gemi turu** seçeneğini açın, ardından kamerayı **Filo** durumuna getirin. Otomatik tur, hareketli geminin etrafında yaklaşık 730 m yarıçap ve 165 m irtifa hedefler. Elle kumanda turu keser. Ekrandaki CV 07 oku geminin yönünü ve yatay uzaklığını gösterir.

| Klavye | İşlev |
| --- | --- |
| Boşluk | Kalkış |
| A / D veya ← / → | Sola veya sağa yatış |
| ↑ / ↓ | Tırmanış veya dalış |
| W / S | Gaz artırma veya azaltma |
| O | Gemi turunu açma ve kapama |
| C | Güverte, takip, kokpit ve filo arasında geçiş |
| V | Sağanak, fırtına ve açık hava |
| H | Görüntü almak için arayüzü gizleme ve geri getirme |
| P veya Esc | Duraklatma ve devam |
| R | Güverteye dönüş ve sıfırlama |

Ses için hoparlör düğmesine dokunun. Motor sesi güçle, ortam sesi yağışla değişir. Kokpite geçmek dış sesleri filtreler. Telefonda yatay kullanım daha geniş görüş sağlar. Hız knot, irtifa metre, yön derece cinsindendir. Kalkış öncesi hız güverteye göredir.

![Kokpit ve yağış](poyraz07-kokpit.jpg)

## Görsel hedef ve motorun durumu

Üç referansın ortak noktaları, parlak gökyüzü önündeki koyu siluetler, ıslak metalde kesintili yansımalar ve yakından uzağa farklı yoğunluktaki ayrıntılardır. Karşılaştırma görseldir. Referansların orijinal modelleri, ışık ayarları veya GPU ölçümleri mevcut değildir. Görüntüler doku veya arka plan olarak kullanılmadı.

| Hedef | Önceki durum | Bu sürüm | Kalan fark |
| --- | --- | --- | --- |
| Üst açı ve hareketli filo | Tek küçük gemi, kısa rota | 300 m güverte, park etmiş çift motorlu jetler, iki refakat gemisi, aydınlatma ve deniz izi | Güverte ekibi sabit. Park uçaklarının ayrı görevleri ve servis araçları yok. |
| Güverte hizasında sinematik ışık | Su gökyüzü rengini örnekliyordu. Bulutlar yüzeyseldi. | İki düzlemsel yansıma, çok ölçekli pürüzlülük, güverte izleri, gölgeler ve hacim içinde 14 adımlı bulut örneklemesi | Metal aşınması işlemsel. Yakın planda sanatçı üretimi PBR kaplamalar, daha ayrıntılı yüzey birleşimleri ve devamlı su spreyi gerekli. |
| Kokpit ve kalkış | Genel takip kamerası ve küçük pervaneli uçuş eğitimi | 3B çerçeve, canlı panel, çift egzoz, ışık parlamaları, toplanan iniş takımı ve güverte kalkışı | Tam kokpit sistemleri, camdaki damla kırılması, pilot ve hareket yakalamalı güverte ekibi yok. |

![Filo görünümü](poyraz07-filo.jpg)

![Gemi çevresinde uçuş](poyraz07-ucus.jpg)

## Fizik ve sınırlar

- Fener Boğazı’ndaki kılavuz gemisinde on istasyon, dalga parçacık hızı, suya göre yanal hareket, bağıl rüzgâr ve sığ su direnci kullanılır. Suya girme derinliği arttıkça dalga hareketi zayıflar.
- Uçak gemisinde ayrı bir hareket modeli var. Gemi 8 m/s ile sabit seyir yapar. Dört dalga örneği yükselme, baş-kıç ve borda hareketini sürer. Koordinat sistemi gemiyi merkezde tutar. Su ile uçak hareketi buna göre kaydırılır. Gemi bu demoda elle sürülemez.
- Jet, güverteye göre 82 m/s hızda ayrılır. Dönüş hıza ve yatışa, tırmanış güce ve sürüklemeye bağlıdır. Düşük hızda kaldırma azalır. Model eğlence amaçlıdır. Güverte ve su teması basitleştirilmiştir. Kule ve diğer uçaklar için ayrıntılı çarpışma, gemiye iniş ve yakalama teli bulunmuyor.
- İlk öncelik güverteye yaklaşma, iniş ve yakalama modeli. Ardından uçuş hattında çalışan personel, animasyonlu servis araçları, özel PBR kaplamalar ve kokpit camı gelir. Mobilde grafik maliyeti yükseltilmeden önce gerçek cihazlarda kare süresi ve ısı ölçülmelidir.

## Mobil bütçe

| Özellik | Masaüstü | Dokunmatik veya eco |
| --- | ---: | ---: |
| Çizim tamponu üst sınırı | 2,2 milyon piksel | 680 bin piksel |
| Deniz ağı | 192 × 192 | 64 × 64 |
| Gölge haritası | 2048 | 512 |
| Park edilmiş jet sayısı | 13 | 8 |
| Bulutlar | Hacimsel | Katmanlı gürültü |
| Yansıma | Yakında güverte 768² ve su 512² | Gökyüzü ve yüzey parlaması |

![Dokunmatik kumandalarla uçuş](poyraz07-mobil.jpg)

Yansıma hedefleri desteklenen WebGL2 cihazlarda açılır. Park uçakları aynı geometriyi paylaşır. Kamera uzaklaştığında ayrıntılar devreden çıkar. Bu sınırlar kare hızı ölçümü değildir.

## Doğrulama

- `pnpm test` dalga hızını, kılavuz gemisi parkurunu, kalkış ve tur yardımını denetler.
- `pnpm build` ve `pnpm exec playwright test tests/carrier.spec.ts` masaüstü ve dokunmatik Chromium'da kameraları, hava değişimini, kalkışı ve turu sınar.
- `pnpm mobile:sync` ardından `node scripts/check-mobile.mjs` iOS ve Android kabuklarına kopyalanan, tarayıcıda istenen web dosyalarını karşılaştırır ve dokunmatik akışı çalıştırır.
