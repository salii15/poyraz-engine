# Poyraz Studio · Arayüz tasarımı ve arazi üretimi

[Kuzey Sırtı projesi](../examples/Kuzey-Sirti.poyproj) · [Oyun paketi](../examples/Kuzey-Sirti.poygame)

**Hazır sahneler → Kuzey Sırtı → Projeyi aç** adımlarını izleyin. **Oyna → Yola çık** ile başlayın. Bir kristal toplayın ve **İlk yardım** düğmesine basın. Canınız 75'ten 100'e çıkar. Envanterden bir kristal harcanır. Görev puanı korunur. Kalan iki kristali alıp geçide ulaşın.

[Telefonda açılış menüsü](kuzey-menu.png) · [Oyun içi görünüm](kuzey-mobil.png)

## Tuvalde çalışmak

![Arayüz tasarımcısı](kuzey-tasarim.png)

1. **Oyun arayüzü** modunu seçin. Bileşenleri alt raftan kesikli alanın içine sürükleyin. Tıklayarak da ekleyebilirsiniz. Telefonda **Bileşenler** panelinden dokunarak ekleyin. Panel kapandıktan sonra parmağınızla taşıyın.
2. Bir bileşeni seçin. Sağ alt köşesinden boyutlandırın. **8 px** düğmesiyle ızgaraya yakalamayı açıp kapatın. Konumu denetçiden de girebilirsiniz. Yüzdeler, bileşenin kendi boyutu çıkarıldıktan sonra kalan hareket alanını gösterir. X ve Y değerleri 100 ise bileşen sağ alt kenara hizalanır.
3. Katmanlar listesinden kapalı kalan bileşenleri seçin. Oklarla sıralamayı değiştirin. Çoğaltma ve silme düğmeleri ile Ctrl+D ve Delete kullanılabilir. Ctrl+Z ile geri alın. Proje başına en fazla 32 bileşen kullanılabilir.
4. Masaüstü ve telefon önizlemeleri arasında geçin. İki görünüm aynı konumları kullanır. Dar alanlarda can, envanter ve düğme genişlikleri sınırlanır. Özel yerleşimlerde üst üste binme olasılığı için iki önizlemeyi de kontrol edin.
5. **Taktik**, **Cam** ve **Köz** takımları birer can barı, envanter, menü ve ilk yardım düğmesi ekler. Önceki katmanları korur. İki takım aynı yere eklenirse katmanları taşıyın veya silin.
6. **Kaydet** düzenlenebilir projeyi, **Dışa aktar** Motor 8 için oyun paketini oluşturur. Arayüzler, akışlar ve üretilmiş yükseklik verisi paketle birlikte gelir.

## Bileşenlerin oyun davranışı

| Bileşen | Davranış |
| --- | --- |
| Menü | Oyun durur. Başlık, devam ve çıkış metinleri değiştirilebilir. Yeniden başlatma seçeneği eklenebilir. Açılış menüsü seçilirse ilk karede menü gösterilir. |
| Buton | Varsayılan akış oyuncuyu zıplatır. Bileşenin kendi Blueprint'i ile farklı bir eylem bağlanabilir. |
| Can barı | Ortak can değeri 0–100 aralığındadır. Sıfırda oyun kaybedilir. Can barı eklenince basit hasar kuralı saniyede en fazla 25 can götürür. Can barı olmayan eski oyunlarda bu kural doğrudan kaybettirir. |
| Envanter | Basit toplama kuralında kristal, sandık ve diğer nesneler sırasıyla kristal, iksir ve anahtar verir. Bağlı akış yoksa iksir eksik canı 25 yeniler. Akış bağlıysa dolu yuvaya basmak bir eşya tüketir ve akışı çalıştırır. |
| Puan | Görev puanını gösterir. Yerleşik sayacı denetçiden ayrıca kapatabilirsiniz. |
| Panel ve metin | Görsel arka plan ve etiket olarak kullanılır. Panel katmanını içeriklerin altına taşıyın. |

Menü bileşeni bir açılış veya duraklatma ekranını yönetir. Çok sayfalı menü yönlendirmesi ve serbest eşya kataloğu bulunmaz. Envanter üç eşya türü içerir. Can ve envanter her yeni oyun turunda sıfırlanır. Tasarım önizlemesindeki değerler örnektir.

## Kodsuz bağlantı

![Kristalle iyileş akışı](kuzey-akis.png)

**Katmanlar → İlk yardım → Bileşen Blueprint’i** yolunu izleyin. **Kristalle iyileş** şablonunda düğmeye basılınca **Eşya yeterli mi?** koşulu çalışır. Evet kolu bir kristal tüketip 25 can ekler. Hayır kolu kullanıcıya bilgi verir. Yeni bağlantı için çıkıştan girişe sürükleyin ve **Uygula** düğmesine basın.

Sahne nesnelerinin akışlarından da hasar verme, iyileştirme, eşya ekleme ve çıkarma eylemlerini kullanabilirsiniz. **Can yeterli mi?** ve **Eşya yeterli mi?** düğümlerinde iki farklı çıkış vardır. Nesneye özel akış basit kuralın yerini alır. Bir kristal için özel akış yazıyorsanız puan ve envanter eylemlerini ayrıca ekleyin.

## Yer şekilleri ve erozyon

**Arazi tasarımı → Arazi üretimi ve erozyon** bölümünde bir arazi kaynağı seçin.

- **Alp sırtları** engebeli yükseltiler, **Katmanlı kanyon** basamaklı duvarlar, **Volkan kalderası** halka biçimli sırt, **Fiyort kıyısı** derin vadiler üretir. Fiyortta su için **Deniz ve kıyı** altında denizi açın.
- **Mevcut arazi** seçeneği fırça izlerini de örnekler. Aynı ayarlarla aynı girdiden aynı sonuç üretilebilir. Çözünürlük 257, 513 veya 1025 örnektir. Aralık, dünya genişliğinin örnek sayısının bir eksiğine bölümüdür. Yeniden örnekleme ince detayları azaltabilir.
- **Hidrolik erozyon** sanal damlaların eğim boyunca toprak kaldırmasını ve taşıdığı tortuyu bırakmasını modeller. **Termal geçiş** seçilen yığılma açısını aşan eğimlerden komşu hücrelere malzeme taşır. İki değeri sıfırlayarak ham üretimi inceleyin. Bu, gerçek bir havzanın ölçülmüş jeolojik simülasyonu değildir.
- **Kabartmayı önizle** işlemi ayrı bir Web Worker üzerinde çalışır ve iptal edilebilir. **Araziye uygula** ile sonuç 16 bit yükseklik haritasına dönüştürülür. Eski yükseklik fırçası verileri kaldırılır. Boya ve bitki maskeleri korunur. **Eğrileri zemine oturt** kontrol noktalarının kotlarını yeni zemine uyarlar. Gerektiğinde geri alın.
- **Doğal görünüm → Sinematik doğa** AgX ton eşleme, ortam gölgeleme, sis, renk ayarı ve kenar yumuşatma uygular. Kaya tabakaları, ıslaklık, kar sınırı ve ayrıntılı ağaçlar ayrı ayarlanır. Yüzey ayrıntısını kapatmak grafik ayarlarını sıfırlamaz. Profili geri almak için doğrudan geri alın.

Yakın çamlar prosedürel dallar ve alfa maskeli iğne yapraklar kullanır. Uzakta ve tasarruf profilinde daha az dal çizilir. Kaya yüzeyi üç eksenden örneklenen dokularla detaylandırılır. Hedef cihazda kare hızını ölçün. Görsel kalite sahnedeki model ve dokulara da bağlıdır.

## Doğrulama

`node scripts/build-ridge.mjs` örnek dosyaları yeniden üretir. `pnpm build`, `pnpm test` ve `pnpm test:e2e` web derlemesini, oyun kurallarını ve editör akışlarını denetler. `pnpm mobile:sync` sonrasında `node scripts/check-mobile.mjs` Android ve iOS web kopyalarını karşılaştırır ve dokunmatik Chromium üzerinden paketi kontrol eder.
