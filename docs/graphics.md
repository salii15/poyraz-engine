# Poyraz Studio ile sahne ışığı ve görüntü ayarları

[Projeyi indir](../examples/Cinematic-Coast.poyproj) · [Oyun paketini indir](../examples/Cinematic-Coast.poygame) · [Dikey telefon önizlemesi](cinematic-mobile.png)

![Sinematik Kıyı](cinematic-coast.png)

## İlk deneme

1. Yerel sunucuyu `pnpm dev` ile başlatın. [Sinematik Kıyı](http://127.0.0.1:5173/?cinema) ve [orijinal sahne](http://127.0.0.1:5173/?coast) aynı kamera ve oyun kurallarını kullanır. Yolun parlak kısımlarını, aracın yere temasını ve uzaktaki kapıları karşılaştırın.
2. [Studio](http://127.0.0.1:5173/) içinde klasör simgesinden `Cinematic-Coast.poyproj` açın. Kendi sahnenizde **Dünya → Grafikler → Sinematik görünüm** düğmesiyle aynı efektleri etkinleştirebilirsiniz. **Kalite** işlem bütçesini belirler. **Sıfırla** kalite tercihini ve yüklenmiş HDR dosyasını koruyarak sahnenin ilk görünümüne döner.
3. **Kaydet** düzenlenebilir projeyi üretir. **Dışa aktar** ile oluşturduğunuz `.poygame` dosyasını [Poyraz Arcade](http://127.0.0.1:5173/?player) içinde açın. Duraklatma menüsündeki kalite seçimi mevcut oyuna anında uygulanır. Proje dosyası ve kayıtlı paket değişmez.

[Studio'da kademeli gölge ayarlarını görüntüle](cinematic-studio.png). Bu ekran görüntüsündeki FPS, Chromium'un SwiftShader yazılım işleyicisi ile alınmıştır.

## Efektleri ayarlama

| Araç | Kullanım |
| --- | --- |
| HDRI | Stüdyo veya Kızıl ufuk seçin ya da panoramik Radiance RGBE `.hdr` yükleyin. Çevre ışığı ve açı ile PBR yüzeylerdeki yansımayı ayarlayın. Arka planda göster seçeneği yerleşik gökyüzünün yerini alır. Kamera pozlaması bütün görüntüyü etkiler. |
| Kademeli gölgeler (CSM) | Güneş ışığı için 2–4 kademe, 40–180 birim mesafe ve 512–2048 piksel harita boyutu seçin. Yakındaki gölgeler bulanıksa önce mesafeyi azaltın. Her kademenin ayrı bir gölge çizim maliyeti vardır. [Gölge vekilleri ve lightmap](render.md) kullanılabilir. |
| SSAO | Temas gölgeleri için örnekleme yarıçapını nesne ölçeğine uydurun. Kenarlar fazla koyulaşırsa yoğunluğu azaltın. |
| SSR | Islak asfalt ve metal gibi parlak yüzeylerde yansıma gücünü ve ışın mesafesini seçin. Işınlar yalnızca ekranda görülen derinliği tarar. Ekran dışında ya da örtülü kalan nesneler yansımaya girmez. İsabet bulunmayınca yüzeyin temel aydınlatması korunur. |
| Volumetrik sis | Renk, yoğunluk, yükseklik ve türbülansı ayarlayın. Örnekler kamera ışını boyunca ilk yüzeye veya en fazla 115 birime kadar toplanır. Saçılım güneş yönünü izler. Hacim içinde gölge haritası örneklenmez. Kıyı sahnesinin uzaklık sisi ayrıca çalışır. |
| Post-processing | ACES Filmic, AgX veya Neutral ton eşleme, kenar yumuşatma, eşikli bloom ve renk düzenleme mevcuttur. Kontrast, doygunluk, sıcaklık, köşe karartma ve film grenini renk düzenleme altında ayarlayın. |

HDR dosyası 2:1 oranında, 64 × 32 ile 4096 × 2048 arasında ve en fazla 12 MiB olmalıdır. Standart `-Y … +X …` yönü desteklenir. Proje ve oyun paketlerinin boyut sınırı 24 MiB'dir. Gömülü dosyalar Base64 ile büyüdüğü için diğer modeller ve dokulara da yer ayırın. Proje kaynak HDR dosyasını tutar. Oyun paketine yalnızca etkin özel HDR eklenir. Motor 6, sürüm 1–5 oyunlarını da açar. [Açık arazi](terrain.md) paketleri motor 6 gerektirir. Efekt ayarları bulunmayan projelerde yeni ekran efektleri kapalıdır.

## Profil sınırları

Otomatik seçim, tarayıcının birincil işaretçisi kaba hassasiyetliyse (`pointer: coarse`) Tasarruf, diğer durumlarda Dengeli kullanır. Bu sınıflandırma cihazın GPU gücünü ölçmez. Tablodaki değerler efektler etkinken ulaşılabilecek üst sınırlardır.

| Profil | Görüntü | HDR genişliği | Efekt genişliği | SSAO örnek | SSR adım | Sis adım | Güneş gölgeleri |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Tasarruf | 0,72 MP | 512 | %33 | 5 | kapalı | 4 | tek harita |
| Mobil Dengeli ve Sinematik | 1,20 MP | 1024 | %50 | 9 | 12 | 8 | 2 × 512 |
| Masaüstü Dengeli | 1,80 MP | 1024 | %50 | 9 | 22 | 8 | 3 × 1024 |
| Masaüstü Sinematik | 3,60 MP | 2048 | %75 | 16 | 36 | 14 | 4 × 2048 |

Efekt ölçeği iki boyuta da uygulanır. SSAO, SSR ve sis tek renk ve derinlik çizimini paylaşır. Bloom yatay ve dikey filtreleri Tasarruf'ta 1/8, diğer profillerde 1/4 boyutta çalışır. Ekran efektleri kapalıysa ara hedefler serbest bırakılır. Desteklenen WebGL 2 cihazlarında ara hedefler 16 bit kayan nokta, diğerlerinde 8 bit renk kullanır. 8 bit yolda parlak alanların aralığı daralır.

## Test

- `pnpm build`, `pnpm test` ve `pnpm test:e2e` ile derleme, paket uyumu, kamera takibi, grafik profilleri ve tarayıcıdaki shader hatalarını kontrol edin.
- `pnpm mobile:sync` sonrasında `node scripts/check-mobile.mjs` ile Android ve iOS projelerine kopyalanan web kaynaklarını karşılaştırın. Test Chromium'da dokunmatik giriş, paket açma, duraklatma, kalite değişikliği, sürüş ve ekran yönü değişimini kapsar.
- Gerçek cihaz ölçümü için aynı rotayı ve kamera açısını koruyarak kare süresi, ısınma ve bellek kullanımını izleyin. Chromium emülasyonu, fiziksel cihazdaki WebView performansı veya mağaza derlemesi hakkında sonuç vermez.
