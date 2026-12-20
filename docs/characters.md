# Karakter, animasyon ve Kıyı Tatbikatı

## İlk tur

**Hazır sahneler → Kıyı Tatbikatı → Projeyi aç → Oyna** yolunu izle. Poyraz Arcade'de Kıyı Tatbikatı düğmesini kullanabilir veya geliştirme sunucusunda [doğrudan oynayabilirsin](http://127.0.0.1:5173/?coast). [Proje](../examples/Coastal-Drill.poyproj) tüm düzenleme verisini, [oyun paketi](../examples/Coastal-Drill.poygame) ise oynatıcı için görünür nesneleri ve Scout modelini içerir. Motor 5, önceki 1–4 sürümlerinin paketlerini de açar. [Materyal ve optimizasyon rehberi](render.md) güncel araçları anlatır.

![Kıyı yolundaki keşif eri ve araç](coast.png)

İki sarı kapıdan geç ve son yeşil kapıya ulaş. Yürüyerek de bitirebilirsin. Araç başlangıçta sağında. İnebilmek için 3 km/sa veya altına yavaşla.

| Hareket | Klavye | Dokunmatik |
|---|---|---|
| Yürü | WASD veya yön tuşları | Sol kol |
| Koş | Shift basılı | Koş düğmesi açıp kapatır |
| Zıpla | Boşluk | Zıpla |
| Araca bin veya in | E | Araca bin veya İn |
| Gaz ve geri | W / S | Kolu ileri veya geri çek |
| Direksiyon | A / D | Kolu sağa veya sola çek |
| Fren | Boşluk | Freni basılı tut |

[Dikey telefon görünümü](coast-mobile.png) · [Araç takip kamerası](driving.png)

## Kendi karakterini kullan

1. **Model aktar** ile [Scout.glb](../examples/Scout.glb) veya [Scout.fbx](../examples/Scout.fbx) seç. Önizlemede klibi ve oynatma hızını ayarla. Bir sahne nesnesi bu klibi döngüde oynatır.
2. **Oyuncu yap** mevcut oyuncunun başlangıç noktasına modeli taşır. Oyuncunun akışı ve fizik ayarları korunur. İçe aktarılan nesne ayrıca sahnede kalmaz. Geri al ile işlemi geri çevirebilirsin.
3. Bekle, Yürü, Koş ve Zıpla satırlarında isimden bulunan eşlemeleri kontrol et. Yön tersse Ön yön ayarını 180° yap. Yürüme hızı Dünya sekmesinde, koşu çarpanı ve zıplama hızı karakterde. Karakterin boyuna göre fizik gövdesini de ayarla.
4. **Olay akışı** içinde örneğin Koşmaya başladığında çıkışını Klip oynat girişine bağla. Klip listesinden seçim yap ve süreyi ayarla. Süre bitince otomatik kontrole dönülür. İstersen ayrı bir olayı Harekete dön düğümüne bağla. Her klip komutu akışın sahibi olan nesneyi etkiler. Koştur komutu belirlenen süreyle koşu çarpanını etkinleştirir. Yön kontrolü oyuncuda kalır.
5. **Yere indiğinde → Mesaj göster** ve **Araca binildiğinde → Mesaj göster** bağlantılarını ayrı ayrı deneyebilirsin. Hareket olayları oyuncunun durum geçişinde bir kez çalışır.

## Dosya hazırlığı

- İskelet, geometri, hareketler ve dokular aynı dosyada olmalı. Örnekteki klipler yerinde oynar. Konumu fizik belirler. Kök hareketini otomatik ayıklama ve farklı iskelete animasyon aktarma bu sürümde yok. Sadece kemik hareketi içeren ayrı bir FBX için önce karakterle birleştir.
- [Three.js FBXLoader](https://threejs.org/docs/pages/FBXLoader.html) için ASCII 7.0 ve üzeri veya ikili 6400 ve üzeri kullan. [GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) yolunda gömülü GLB 2.0 destekleniyor. Harici dosya adresleri kapalı. Dosya başına en fazla 8 MiB, 200 bin üçgen, 500 parça, 128 klip ve paket başına 24 MiB sınırı var.
- Karakter başına bir [AnimationMixer](https://threejs.org/docs/pages/AnimationMixer.html) çalışır. [AnimationAction](https://threejs.org/docs/pages/AnimationAction.html) ile klipler 160 ms boyunca harmanlanır. Zıplama için ayrı bir klip seçildiğinde son kare inişe kadar tutulur.
- Özgün örnek iskeleti yeniden üretmek için depo kökünde Blender 5.2 ile `blender -b --factory-startup --python scripts/scout.py`, ardından `node scripts/coast.mjs` çalıştır. İlk komut örnek FBX ve GLB'yi, ikincisi örnek paket ve projeyi yeniden yazar.

## Dünya modülleri

Kıyı şablonunda **Dünya** panelinden ışık, sis, pozlama, gökyüzü, dalga şiddeti, deniz, bitki örtüsü ve devriye aracını değiştir. Arazi menüsü bitki ve zemin renklerini seçer. Nesneye odaklan düğmesiyle uzaktaki kapılara gidebilirsin.

| Modül | Sorumluluk |
|---|---|
| [terrain.ts](../packages/runtime/src/environment/terrain.ts) | Tekrarlanabilir yükseklik alanı, asfalt, yol çizgileri, kaya, ot ve ağaç örnekleme |
| [sky.ts](../packages/runtime/src/environment/sky.ts) | Güneş yönü, gökyüzü renkleri ve hareketli bulutlar |
| [sea.ts](../packages/runtime/src/environment/sea.ts) | Dalga yer değiştirmesi, yüzey normalleri, Fresnel ve güneş parlaması |
| [coast.ts](../packages/runtime/src/environment/coast.ts) | Dünya katmanlarını birleştirme ve karakteri izleyen gölge alanı |
| [convoy.ts](../packages/runtime/src/environment/convoy.ts) | Kontrol noktaları, kuleler, arazi aracı gövdesi ve dört hareketli tekerlek |
| [vehicle.ts](../packages/runtime/src/vehicle.ts) | [cannon-es RaycastVehicle](https://pmndrs.github.io/cannon-es/docs/classes/RaycastVehicle.html) ile gaz, fren, direksiyon ve bağımsız süspansiyon |

Sahne, [WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html) üzerinde ACES filmik ton eşleme, fiziksel tabanlı malzemeler, takip eden gölgeler ve uzaklık sisi kullanır. Dokunmatik cihazlarda gölge haritası çözünürlüğü ve bitki yoğunluğu düşürülür. Deniz gökyüzü ve güneş ışığını yaklaşık olarak yansıtır. Dinamik nesnelerin gerçek zamanlı yansımaları ve su fiziği bulunmuyor.

Tatbikat, araçlı ve yaya geçişi sınayan stilize bir eğitim parkurudur. Fizik düz yol koridoruna uygulanır. Dağlar ve deniz görsel çevredir. Şablonda tek araç ve sabit park konumu var. Tam ölçekli askerî simülasyon, açık dünya akışı ve fiziksel cihaz performans doğrulaması ileri aşamalara kalıyor.

## Doğrulama

Depo kökünde Node 24+ ve pnpm 10.4.1 kullan.

1. `pnpm test` ile durum geçişlerini, dışa aktarılan iki iskeletin döngülerini, parkuru, fren ve direksiyon davranışını, engelli taraftan inmeyi ve Blueprint olaylarını doğrula.
2. `pnpm build` ve `pnpm test:e2e` ile üretim derlemesini Chromium'da çalıştır. Playwright tarayıcısı eksikse `pnpm exec playwright install chromium` kullan.
3. `pnpm mobile:sync` ve ardından `node scripts/check-mobile.mjs` ile Android ve iOS dizinlerine kopyalanan web kaynaklarının eşleşmesini ve dokunmatik akışı kontrol et. Windows üzerinde iOS için web varlıkları kopyalanır. Yerel iOS derlemesi için macOS ve Xcode gerekir. Bu testler gerçek telefonlardaki kare hızını, sıcaklığı veya pil tüketimini ölçmez.
