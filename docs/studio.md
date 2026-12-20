# Poyraz Studio ve Poyraz Arcade

[Arazi atölyesi ve Çam Geçidi](terrain.md) · [Grafik ayarları, mobil kalite ve Sinematik Kıyı](graphics.md)

![Kristal Vadisi editörde](studio.png)

[Yeni mekanikler ve örnek proje](mechanics.md) · [Görsel olay akışları](blueprint.png)

## Kodsuz ilk oyun

1. Node 24+ ve pnpm 10.4.1 ile ana klasörde `pnpm install --frozen-lockfile` ve `pnpm dev` çalıştırın. Vite'ın verdiği yerel adresi açın. Uzaktan erişim için HTTPS kullanın. WebGL 2 ve Web Crypto gerekir.
2. Alt rafta **Hazır sahneler** bölümünden Çam Geçidi, Kıyı Tatbikatı, Kristal Vadisi, Karlı Zirveler, Kanyon Koşusu veya Boş sahne seçin. Bir şablonu açtığınızda ayrı yerel proje oluşur. Üstte proje adına tıklayarak yeniden adlandırın veya **Projelerim** ile önceki taslağa dönün.
3. Nesneyi raftan sürükleyin veya eklemek için tıklayın. Sahne ağacından ya da 3B görünümden seçin. Boş alanı sürüklemek kamerayı döndürür. Fare tekerleği ve iki parmak yakınlaştırır. Nesne adına çift tıklama odaklar. Üstteki hedef düğmesi kamerayı sıfırlar.
4. **Özellikler** panelinde adı, konumu, açıyı, ölçeği ve rengi ayarlayın. Sayısal alanlarda Enter ile onaylayın. Nesne sürüklerken Shift, X ve Z konumunu tam sayıya yuvarlar. E veya R ile nesne üzerinde yatay sürüklemek nesneyi döndürür ya da boyutlandırır. Q veya W ile konumlandırmaya dönün.
5. **Davranış** bölümünde teması puan kazanma, engel, hızlanma, kaybetme veya bitiş eylemine bağlayın. Örneğin boş sahneye bir kristal ve geçit ekleyin. Kristali 3 puan yapıp **Dünya** altında hedefi 3 olarak belirleyin. Geçidi kristalin arkasına taşıyın.
6. **Oyna** ile deneme başlatın. WASD, yön tuşları, sanal kol veya zemine dokunma ile ilerleyin. Escape duraklatır. Çıkış, tasarımı değiştirmeden editöre döner.
7. **Kaydet** ile .poyproj, **Dışa aktar** ile .poygame indirin. Proje menüsünden **Paket oynatıcı** açın. Oyun paketini seçin. Sonraki açılışlarda oyun bu tarayıcının cihaz kütüphanesinde görünür.

Kısayollar arasında Ctrl/Cmd + S, O, D, Z ve Shift + Z ile Delete ve F5 bulunur. Telefon boyutunda sahne ağacı, nesneler ve özellikler alt menüden açılır.

## Dosyalar ve ortak motor

| Özellik | .poyproj | .poygame |
| --- | --- | --- |
| İlk dört bayt | PZP1 | PZG1 |
| 4–35 arası baytlar | Gövdenin SHA-256 özeti | Aynı |
| 36. bayttan itibaren | UTF-8 JSON, proje şeması 1 | UTF-8 JSON, oyun şeması 1 |
| İçerik | Düzenlenebilir sahne, seçim ve gizli nesneler | Görünür nesneler, kurallar, motor ve kütüphane sürümü |
| Açan bileşen | Studio | Arcade |

Okuyucu 24 MiB sınırını, türü, özeti ve alanları denetler. SHA-256, dosya hasarını belirler. Yayıncı kimliğini doğrulamaz. Genel bir içerik dağıtım servisi açılmadan önce imzalı katalog, yetkilendirme ve dağıtım kontrolleri tasarlanmalı. Kod dosyası veya çalıştırılabilir betik yüklenmez.

Hazır modeller kütüphane 1 içinde üretilir. İçe aktarılan modeller ayrıca oyun paketine gömülür. Oyun paketinin açılması için uyumlu oynatıcı gereklidir. Yeni seviye, yerleşim, puan ve mevcut davranış kombinasyonları dosyayla taşınabilir. Yeni bir davranış veya model türü için motor/kütüphane güncellemesi gerekir.

Bu sürüm tek sahne, tek oyuncu, en fazla 120 nesne ve üstten görünümlü toplama oyunlarına odaklanır. 3B kutu ve küre çarpıştırıcıları, zıplama, statik model aktarımı ve olay grafikleri motor 2 ile kullanılabilir. Dışa aktarmada bitiş nesnesi ve puan toplamı denetlenir. Engellerin oluşturduğu yolun geçilebilirliği elle sınanmalıdır.

## Yerel saklama

- Studio, taslakları UUID ile kaydeder. Açık arazi, model, lightmap, HDRI veya doku içeren projeleri IndexedDB içinde, proje dizinini ve küçük projeleri localStorage içinde tutar. Her sekmede bir proje düzenleyin. Aynı taslak iki sekmede aynı anda düzenlenirse son yazan değişikliği kaydeder. Geri alma oturum içinde 60 adıma kadar çalışır.
- Arcade, paketleri içerik özetiyle IndexedDB'de saklar. Aynı dosyayı tekrar açmak yeni kopya oluşturmaz. Oyuncu ilerlemesi henüz kaydedilmez.
- Tarayıcı verilerinin silinmesi yerel dosyaları kaldırır. Ayrı bir .poyproj yedeği indirin. Bu sürümde hesap, oyun indirme sunucusu ve bulut eşitlemesi bulunmuyor.

## Derleme ve test

| Komut | Sonuç |
| --- | --- |
| `pnpm build` | Studio, Arcade ve önceki demo için web çıktısı |
| `pnpm mobile:sync` | Sadece Arcade için dist-mobile üretir, Android ile eşitler ve iOS projesine kopyalar. macOS'ta iOS eşitlemesi de yapılır. |
| `node scripts/examples.mjs` | Üç örneğin altı dosyasını yeniden üretir ve okuyarak denetler |
| `pnpm test` | Saat, kaynak ömrü, dosya ve oyun kuralları |
| `pnpm exec playwright install chromium --only-shell` | Tarayıcı testi kurulumu |
| `pnpm test:e2e` | Web derlemesinden sonra çalıştırılır |
| `node scripts/check-mobile.mjs` | Mobil eşitlemeden sonra çalıştırılır. Her iki kabuğa kopyalanan web kaynaklarını karşılaştırır, Chromium ile paket açmayı ve tekrar yüklemeyi sınar. |

[Telefon boyutunda oynatıcı](player.png) · [Örnek dosyalar](../examples) · [İlk teknik demo ve cihaz hazırlığı](development.md)

Mobil ekran görüntüsü ve otomasyon sonuçları Chromium emülasyonudur. Gerçek cihaz FPS ölçümü, APK/IPA derlemesi, mağaza incelemesi ve native dosya seçicileri ayrıca doğrulanmalıdır.
