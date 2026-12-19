# Poyraz 07 · Güverte uçuşu

Poyraz Arcade’de **Poyraz 07 · Güverte uçuşu** seçeneğini açın. Geliştirme sunucusunda [doğrudan uçuşa](http://localhost:5173/?carrier) veya [düşük maliyetli görünüme](http://localhost:5173/?carrier&eco) geçebilirsiniz. Bu sahneyi Studio ile özelleştirebilir ve Arcade için paketleyebilirsiniz. Harici varlık indirme gerektirmez.

![Güverte kamerası](poyraz07-guverte.jpg)

## Studio’da güverte projesi

**Hazır sahneler → Poyraz 07 · Uçak gemisi → Projeyi aç** yolunu izleyin. Alternatif olarak [örnek projeyi](../examples/Poyraz-07.poyproj) Studio’da, [oyun paketini](../examples/Poyraz-07.poygame) Arcade’de açabilirsiniz. Proje ve oyun dosyaları Motor 11 ile çalışır. Eski sürümlerde oluşturulan normal sahneler de açılabilir.

![Studio önizlemesi ve egzoz denemesi](guverte-studio.jpg)

1. Güverte, İniş okulu, Fırtınada iniş veya Mobil ayarından başlayın.
2. Başlangıç kamerasını önizlemenin üstünden seçin. Damlaları görmek için Kokpit ile Fırtına’yı birlikte seçin. Egzozu dene düğmesi yerde tam güç görünümünü gösterir.
3. Personel ve park uçağı sayısını, panel kaplamalarını, cam ve egzoz şiddetini değiştirin. Tasarruf anahtarı dokunmatik cihaz bütçesini masaüstünde de uygular.
4. Oyna ile seçilen başlangıcı sınayın. Kaydet, düzenlenebilir proje oluşturur. Dışa aktar ile Arcade paketini indirin. Şablon, kendi sahne düzenleyicisini kullanır. Serbest nesne yerleşimi ve Blueprint bağlantıları henüz bu sahne türünde yoktur.

## Yaklaşma ve iniş

**İniş eğitimi** ile son yaklaşmaya geçin. Yardım, güverte ile aynı hizada alçalır, teker koyar ve kancayı teller üzerinden geçirir. Bir tel yakalanınca hat gerilir, jet güverte üzerinde yavaşlayıp durur ve tel numarası görünür. **Yeni uçuş** sahneyi seçilen başlangıca döndürür.

| Tuş | İşlev |
| --- | --- |
| T | Hazır durumunda son yaklaşmayı başlatır. |
| L | Uçuşta iki dönüş ve bir düz bölümle gemiye dönüşü başlatır. Tekrar basmak yardımı bırakır. |
| G | İniş takımını açar veya kapatır. |
| K | Yakalama kancasını indirir veya toplar. |

Elle inişte ekrandaki hat ve süzülüş farkını sıfıra yaklaştırın. Pozitif değerler pistin sağında veya hedef yüksekliğin üzerinde olduğunuzu gösterir. Uçuş kumandası, takım ya da kanca değişikliği otomatik yardımı keser. Takım açıkken jet varsayılan olarak hafif alçalır. Tel kaçırılırsa jet pas geçer. Takım kapalıysa veya temas çok sertse deneme sona erer.

![Dokunmatik iniş eğitimi](guverte-inis.png)

![Kokpitte yağmur damlaları](guverte-yagmur.jpg)

## Motor bileşenleri

- `@platform/runtime/carrierConfig` hazır ayarları, doğrulama şemasını ve kalite sınırlarını sağlar. `carrierLevel(config)` ile yeni proje oluşturulur.
- `@platform/runtime/flight` içindeki `Sortie` sınıfı kalkış, dönüş, son yaklaşma ve iniş durumlarını yönetir. `returnToShip()` bulunduğunuz yerden dönüşü, `finalApproach(false)` elle iniş eğitimini başlatır.
- `carrierModels`, `carrierPanels`, `carrierCrew` ve `carrierEffects` ayrı çalışma zamanı modülleridir. `panelMaps(low)` ile oluşturulan renk, normal ve birleşik AO, pürüzlülük ve metalik haritaları aynı sahnedeki modeller paylaşır. Kaplamayı UV içeren, indekslenmemiş üçgen geometrisine uygulayın. Sahneyi kaldırırken `dispose()` çağırın.
- Ekip hareketleri eklemlerin konumlarını hesaplar. Bacaklar, gövde ve başlıklar üç ortak çizim grubunda toplanır. Hareketler oyun durumuna bağlıdır. Kayıttan alınmış karakter animasyonları kullanılmaz.
- Mobil profilde kaplama boyutu 512’den 256’ya iner. En fazla dört personel saniyede 15 kez güncellenir. Damlalar ekran kopyası kullanmaz. Egzozun güverteye ek noktasal ışığı kapatılır.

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
| Üst açı ve hareketli filo | Tek küçük gemi, kısa rota | 300 m güverte, park etmiş çift motorlu jetler, iki refakat gemisi, aydınlatma ve deniz izi | Güverte ekibi işlemsel hareket ediyor. Park uçaklarının ayrı görevleri ve servis araçları yok. |
| Güverte hizasında sinematik ışık | Su gökyüzü rengini örnekliyordu. Bulutlar yüzeyseldi. | İki düzlemsel yansıma, çok ölçekli pürüzlülük, güverte izleri, gölgeler ve hacim içinde 14 adımlı bulut örneklemesi | Metal aşınması işlemsel. Yakın planda sanatçı üretimi PBR kaplamalar, daha ayrıntılı yüzey birleşimleri ve devamlı su spreyi gerekli. |
| Kokpit ve kalkış | Genel takip kamerası ve küçük pervaneli uçuş eğitimi | 3B çerçeve, canlı panel, çift egzoz, ışık parlamaları, toplanan iniş takımı ve güverte kalkışı | Tam kokpit sistemleri, pilot ve hareket yakalamalı güverte ekibi yok. |

![Filo görünümü](poyraz07-filo.jpg)

![Gemi çevresinde uçuş](poyraz07-ucus.jpg)

## Fizik ve sınırlar

- Fener Boğazı’ndaki kılavuz gemisinde on istasyon, dalga parçacık hızı, suya göre yanal hareket, bağıl rüzgâr ve sığ su direnci kullanılır. Suya girme derinliği arttıkça dalga hareketi zayıflar.
- Uçak gemisinde ayrı bir hareket modeli var. Gemi 8 m/s ile sabit seyir yapar. Dört dalga örneği yükselme, baş-kıç ve borda hareketini sürer. Koordinat sistemi gemiyi merkezde tutar. Su ile uçak hareketi buna göre kaydırılır. Gemi bu demoda elle sürülemez.
- Jet, güverteye göre 82 m/s hızda ayrılır. Dönüş hıza ve yatışa, tırmanış güce ve sürüklemeye bağlıdır. Düşük hızda kaldırma azalır. Model eğlence amaçlıdır. Güverte ve su teması basitleştirilmiştir. Kule ve diğer uçaklar için ayrıntılı çarpışma bulunmuyor. İniş yardımı kinematik bir rota izler. Telin yavaşlatması sabit ivme ile modellenir.
- Egzoz görsel bir gölgelendiricidir. Gaz akışının diğer nesnelere fiziksel etkisi modellenmez. Mobilde grafik maliyeti yükseltilmeden önce gerçek cihazlarda kare süresi ve ısı ölçülmelidir.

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

- `node scripts/build-carrier.mjs` örnek proje ile oyun paketini yeniden oluşturur.
- `pnpm exec playwright test tests/hangar.spec.ts` Studio önizlemesini, iniş eğitimini ve dışa aktarmayı denetler.
- `node scripts/check-mobile.mjs --carrier` mobil derleme kopyalarında kokpit, iniş ve kalkışı sınar.

- `pnpm test` dalga hızını, kılavuz gemisi parkurunu, kalkış ve tur yardımını denetler.
- `pnpm build` ve `pnpm exec playwright test tests/carrier.spec.ts` masaüstü ve dokunmatik Chromium'da kameraları, hava değişimini, kalkışı ve turu sınar.
- `pnpm mobile:sync` ardından `node scripts/check-mobile.mjs` iOS ve Android kabuklarına kopyalanan, tarayıcıda istenen web dosyalarını karşılaştırır ve dokunmatik akışı çalıştırır.
