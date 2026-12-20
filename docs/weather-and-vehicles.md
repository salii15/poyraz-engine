# Poyraz Studio · Hava ve araçlar

Studio’da **Hazır sahneler** bölümünden bir parkur açıp **Oyna** düğmesine basın. Arcade’de aynı adlı üç parkur hazır gelir. Kendi sürümünüzü dışa aktarıp başka bir cihazda **Oyun dosyası** ile açabilirsiniz.

| Sahne | Düzenleme | Oynatma | Yerel adres |
| --- | --- | --- | --- |
| Dağ Sürüşü | [Proje](../examples/Mountain-Drive.poyproj) | [Paket](../examples/Mountain-Drive.poygame) | `/?vehicle=truck` |
| Uçuş Okulu | [Proje](../examples/Flight-School.poyproj) | [Paket](../examples/Flight-School.poygame) | `/?vehicle=plane` |
| Açık Deniz | [Proje](../examples/Open-Sea.poyproj) | [Paket](../examples/Open-Sea.poygame) | `/?vehicle=boat` |

<p>
  <img src="mobile-drive.png" width="30%" alt="Dağ Sürüşü, vites ve devir göstergesi"/>
  <img src="mobile-flight.png" width="30%" alt="Uçuş Okulu, çift kumanda ve uçuş göstergeleri"/>
  <img src="mobile-sea.png" width="30%" alt="Açık Deniz, dümen ve hız göstergesi"/>
</p>

## Hava ve zaman

**Dünya → Ortam → Dinamik hava ve zaman** seçeneği arazi ve kıyı sahnelerinde çalışır. Saati ve bir tam günün kaç dakika süreceğini seçin. Süreyi sıfırladığınızda saat sabit kalır ve hava değişmeye devam eder. **Değişken** modunda sırasıyla açık gökyüzü, kapalı hava, yağmur, kapalı hava, kar ve tekrar kapalı hava görülür. Geçişler her aralığın ikinci yarısında başlar. Rüzgâr yönü 0° iken hava −Z yönüne, 90° iken +X yönüne hareket eder.

Yağmurda toprak ve asfalt koyulaşır, yüzey parlaklığı artar. Kar, yüzey eğimine ve yağışın şiddetine göre görünür. Kar kalınlığı fiziksel olarak birikmez. Hareketli gökyüzünü görmek için HDRI arka planını kapatın. Sabit ışık hazır ayarlarından birini seçmek dinamik havayı kapatır.

**Arazi → Doğal görünüm → Sinematik doğa** ile ayrıntılı ladin, eğimli çimen yaprakları, katmanlı kaya ve zemin ayrıntılarını etkinleştirin. Hazır parkurlarda ayrıntılı doğa açık gelir. Geometriler ve dokular çalışma anında üretilir.

## Kendi parkurunuzu kurun

1. Açık arazide gezgini düz bir başlangıç noktasına yerleştirin. İlk yön 0° iken araç −Z yönüne bakar.
2. **Dünya → Araç simülasyonu** altında araç tipini, kütleyi, gücü ve yönü ayarlayın. Yeni araçlı parkurlarda varsayılan yerçekimi 9,81 m/sn². Projede kayıtlı özel yerçekimi korunur.
3. 4×4 için lastik tutuşunu, uçak için kanat alanını, tekne için gövde enini ayarlayın. Tekne seçmek, eksikse deniz yüzeyi ekler. Başlangıçta en az bir metre derinlik bırakın. Deniz yüzeyini kaldırmak için araç tipini önce **Yaya** yapın.
4. **Araçta başla** kapalıysa araç gezginin sağında park eder. Blueprint’te araca binme ve inme olaylarına davranış bağlayın. Hareket ederken, havadayken veya suyun ortasında araçtan inemezsiniz.
5. Puan toplayan geçitler ve bitiş geçidi yerleştirin. Uçuş için arazi üzerindeki nesnelerin Y değerini 400 metreye kadar ayarlayabilirsiniz. Eğitim parkurlarında üç turuncu kontrol noktasından ve ardından yeşil bitişten geçin.

| Araç | Klavye | Dokunmatik |
| --- | --- | --- |
| 4×4 | W/S ileri ve geri, A/D yön, boşluk fren | Sol kol ve Fren |
| Uçak | W/S gaz artır ve azalt, A/D yatış, ↓ burnu kaldır, ↑ burnu indir, Q/C yön dümeni, boşluk teker freni | Sol kol gaz ve yatış, sağ kol irtifa ve yön dümeni |
| Tekne | W/S ileri ve geri itki, A/D dümen, boşluk ters itki | Sol kol ve Ters itki |

**E** binip inmeyi, **R** aracı başlangıca döndürmeyi sağlar. Sıfırlama puanı korur. Harita sınırında araç da başlangıca döner. Uçuş Okulu’nda tam gaz verin. Pistte 90 km/sa civarında aşağı okla burnu kaldırmaya başlayın. Tırmanmaya geçince dümeni bırakın. Bunlar yalnızca bu oyun parkurunun ayarlarıdır.

## Model ve sınırlar

Her açık arazi projesinde bir aktif araç bulunur. Eski kıyı sahnesi kendi sürüş sistemini korur. Yeni araçlar Cannon gövdelerine kuvvet ve tork uygular. Araçlı projeler, dinamik hava ve yüksek nesne konumları Motor 9 paketi üretir. Eski projeler ve oyunlar açılabilir.

- 4×4 dört tekerin süspansiyonunu ışınla örnekler. Altı ileri vites, tork eğrisi, frenleme, havanın direnci ve yağışa bağlı tutuş kullanır.
- Sabit kanatlı uçak, rüzgâra göre hava hızından kaldırma ve sürüklemeyi hesaplar. Hücum açısı büyüdüğünde kaldırma azalır. Göstergede TAS hava hızını, metre değeri dünya koordinatındaki yüksekliği belirtir.
- Tekne dalga yüksekliğini altı konumda örnekler. Yüzdürme, dikey sönümleme, yanal sürükleme, pervane ve dümen etkileri ayrı uygulanır. Deniz dalgası ve tekne aynı temel dalga denklemini kullanır. Nehir ve göllerde yüzdürme yoktur.

Katsayılar oyun için yaklaşık değerlerdir. Gerçek araç telemetrisiyle kalibrasyon, hasar modeli, ayrıntılı lastik deformasyonu ve akışkan simülasyonu kapsam dışındadır.

## Doğrulama

- `node scripts/build-training.mjs` örnek proje ve paketleri yeniden üretir.
- `pnpm test` zaman geçişlerini, kalkışı, frenlemeyi, dümen tepkisini ve üç paketin bitirilebildiğini sınar.
- `pnpm build` sonrasında `pnpm exec playwright test tests/sim.spec.ts` editörü, shader derlemesini ve mobil kumandaları sınar.
- `pnpm mobile:sync` ve `node scripts/check-mobile.mjs` mobil web derlemesini iki uygulamaya kopyalar ve dosya eşitliğini denetleyerek Chromium’da çalıştırır.

Dağ Sürüşü başlangıcında (X 0, Z 3) normal yarıçapta 121 parçada 772.648 bitki ve kaya üçgeni bulunur. Mobil ayrıntılı doğa profilinde 49 parçada 122.288 üçgen bulunur. Bu sayılar kamera elemesinden önceki geometri toplamıdır. Yağış bütçesi 3.200 yerine 640 parçacıktır. Fiziksel cihazda FPS, güç tüketimi ve sıcaklık ayrıca ölçülmelidir.
