# Fener Boğazı · Motor 10

[Studio projesini indir](../examples/Lighthouse-Strait.poyproj) · [Arcade paketini indir](../examples/Lighthouse-Strait.poygame)

**Hazır sahneler → Fener Boğazı → Projeyi aç** yoluyla başlayın. **Oyna** ile dümene geçin. Yerel sunucuda `/?vehicle=ship` aynı parkuru doğrudan açar. Üç turuncu şamandıra çiftinin arasından sırayla geçin, ardından yeşil çifte ulaşın.

## Gemi kullanımı

| Kumanda | Etki |
| --- | --- |
| W / S veya kolu ileri / geri itmek | Makine emrini değiştirir. Kol ortalandığında son emir korunur. |
| A / D veya kolun yatay ekseni | Dümeni çevirir. Dönüş, hız ve pervane akımıyla değişir. |
| Boşluk veya **Ters itki** | Makine emrini sıfırlar, hareketin tersine itki uygular. Gemi mesafe kat ederek yavaşlar. |
| **Rota tut** | O anki konum ve baş açısı üzerinden düz bir hat tutar. Elle dümen, gaz azaltma veya ters itki yardımı sonlandırır. |
| **Köprüüstü** | Takip kamerası ile köprüüstü arasında geçiş yapar. İçeride dış sesler filtrelenir. |
| **Sesi aç → Düdük** | Kısa gemi düdüğü çalar. Tekrar için kısa bir süre bekler. |
| R veya ↺ | Aracı başlangıca döndürür. Toplanan puanları korur. |

Rota tutma, engellerin etrafından dolaşmaz. Gövde merkezinde ve pruvanın önünde dört derinlik örneğinden biri 2,5 metrenin altına indiğinde göstergede **Sığ su** yazısı çıkar. Derinlik, ortalama deniz düzeyinden tabana olan mesafedir. Bu bir oyun modelidir.

## Deniz ve kıyı

**Arazi → Deniz ve kıyı** bölümünde su seviyesini belirleyip **Deniz modeli** listesinden bir başlangıç ayarı seçin. Koy kısa dalgalar, Kıyı belirgin köpük, Okyanus uzun dalgalar verir. Dalga yönü, uzunluğu, boyutu, kıyı köpüğü ve berraklık ayrı ayarlanır. Basit seçenek önceki su modelini kullanır.

Deniz tabanı, arazi fırçası ve yükseklik haritasıyla şekillenir. Sığlıklar dalgayı küçültür. Suyun derinliğine göre renk ve kıyı köpüğü değişir. Kum geçişini ikinci arazi katmanının rengi ve PBR haritaları belirler. Elle boyanmış katmanlar korunur.

**Dünya → Araç simülasyonu** altında kılavuz gemisini seçin. Gezgin başlangıcını derin, açık bir alana alın. Örnek gövde 56 ton, 5,4 metre eninde ve 1.200 kW gücündedir. On yüzdürme noktası ile görsel deniz, dört yönlü dalga bileşenini ve rüzgâr katsayısını paylaşır. Görsel ağ çözünürlüğü ve üçgenler arasındaki geçişler nedeniyle fizik ile su çizgisi birebir örtüşmeyebilir. Köpük ve pervane izi görseldir. Bir sahnede tek aktif araç vardır. Göl ve nehirler ayrı yüzeyler olarak kalır.

## Hava ve ses

**Dünya → Ortam → Dinamik hava ve zaman** seçeneğini açın. Şafak, Ay ışığı, Tipi veya Sağanak ile başlayın. **Gökyüzü ve atmosfer** altında ayın aydınlık oranı, pus, bulut örtüsü ve şimşek ışığı bulunur. Gün süresini sıfırlamak yalnızca saati sabitler. Değişken mod bulut, yağmur, kar ve fırtına arasında geçiş yapar. Hareketli gökyüzünü görmek için HDRI arka planını kapatın.

Fırtına dalgaları ve rüzgârı güçlendirir. Şimşek ile gök gürültüsü aynı olaydan türetilir. Gök gürültüsü sanal mesafeye göre gecikir. Hareketi azaltma tercihi açıkken parlama bastırılır. Işık ve ses ayrı kapatılabilir.

![Fırtına ve ses önizlemesi](sound-studio.png)

**Dünya → Ses stüdyosu** içinde Dengeli, Kabin veya Doğa karışımını seçin. Dinleme menüsü Başlangıç, Seyir ve Kabin içi koşullarını önizler. **Sesi önizle** ile değişiklikleri dinleyin. Ana ses, rüzgâr, yağış, gök gürültüsü, kıyı, doğa, motor ve bildirimlerin seviyeleri projeyle kaydedilir. Sesler Web Audio ile üretilir. Oynatıcı sesi kullanıcı dokunuşuyla başlatır, duraklatınca ve sekme gizlenince askıya alır. Önizleme kendi saatiyle başlar ve oyun açılınca kapanır.

## Kurucu ve HUD

**Kurucu** ile nesne dizisi, çember, ızgara, koruluk, depo veya parkur ekleyin. Haritaya tıklayıp merkezi değiştirin. Adet, yön, metre aralığı ve suya hizalamayı ayarlayın. Gri noktalar var olan nesnelerdir. Yakınlık uyarısı yaklaşık konumlara dayanır. Harita sınırını aşan yerleşimler engellenir. Tüm grup tek işlemle geri alınabilir. Parkur kipi hedef puanı yeni kristal sayısına ayarlar.

![Önizlemeli toplu yerleşim](scene-builder.png)

**Oyun arayüzü → İkonlar** sekmesinde 40 simge arasından arayın. Tuvale sürükleyin veya dokunun. Mevcut bir butonu seçip **İkon seç** bölümünden görünümünü değiştirin. Butonun Blueprint bağlantısı korunur. Tek başına ikon görsel bir katmandır.

**HUD** sekmesindeki Deniz, Uçuş veya Sürüş takımı dört bileşen ekler. Tekil bir göstergeyi de sürükleyebilirsiniz. **Veri kaynağı** menüsünde hız, deniz hızı, yön, irtifa, saat, rüzgâr, gaz ve derinlik vardır. Tasarım ekranında örnek değerler, oynatıcıda simülasyon verileri görünür.

![Gösterge kütüphanesi](gauge-library.png)

## Tekrar üretme ve denetim

- `node scripts/build-training.mjs ship` örnek projeyi ve paketi yeniden üretir.
- `pnpm test` dalga, rota, zamanlama, durum geçişleri ve paket testlerini çalıştırır.
- `pnpm build` ardından `pnpm exec playwright test tests/voyage.spec.ts` yerleşimi, HUD’u, canlı Web Audio sinyalini ve gemi kumandalarını sınar.
- `pnpm mobile:sync` ardından `node scripts/check-mobile.mjs` Android ve iOS kabuklarına kopyalanan web dosyalarını karşılaştırır ve dokunmatik Chromium’da çalıştırır.
