# Prefab ve Blueprint sınıfları

Prefab, nesnenin ortak bileşenlerini saklayan bir sınıftır. Sınıfa bir Blueprint eklersen aynı davranışı her bağlı nesne kullanır. Her sahne ayrı bir Poyraz projesidir.

![Sınıf varsayılanları ve üç boyutlu önizleme](prefab-class.jpg)

## Örnek bir ödül kasası

1. **Nesneler** panelinden **Kasa** ekle. Denetçide **Prefab oluştur** düğmesine bas. Kasa, sınıfın ilk bağlı nesnesi olur. Bir klasör seçerek başlamak için **İçerik → Seçilenden oluştur → Prefab oluştur** yolunu kullan.
2. **Sınıfı aç** düğmesine bas veya **İçerik** panelinde prefab kartına çift tıkla. Önizlemeyi sürükleyerek döndür. **Fizik** kısayoluyla gövdeyi ve çarpıştırıcıyı, **Materyal** ile yüzeyi ayarla.
3. **Sınıf Blueprint’i** ile olay akışını aç. Bir şablon seç, puan miktarını değiştir ve **Uygula** ile sınıf taslağına dön.
4. **Ana prefabı güncelle** ile yeni sürümü yayımla. Bu işlem o sınıfa bağlı diğer sahneleri de etkiler. Yayımlanmamış taslağı kapatırsan değişiklikler kaybolur.
5. Prefab kartını 3B görünüme sürükle, **Bağlı kopya ekle** düğmesini kullan veya bir kopyayı **Ctrl + D** ile çoğalt.
6. Başka bir projede **İçerik → Prefablar → Projeye bağla** ile sınıfı al. Ardından sahneye bağlı kopya ekle.

## Tek bir kopyayı özelleştirme

![İki bağlı kasa ve kopyaya özel ölçek](prefab-instance.jpg)

- Konum, yön, ad ve görünürlük her nesneye özeldir. Sınıf değiştiğinde korunur.
- Ölçek, renk, materyal, fizik gövdesi, animasyon ayarları, Blueprint, basit kural, puan, dönme, LOD ve gölge ayarları sınıftan gelir. Modelin kendisi ve nesne türü sınıf oluşturulduğunda belirlenir.
- Kopyada değişen bileşenler denetçide sarı düğmelerle gösterilir. Bir düğmeye basarak sadece o bileşeni, **Sıfırla** ile tümünü sınıftan geri al. Materyal, fizik ve Blueprint ayrı ayrı bütün olarak değerlendirilir. Örneğin kendi fizik ayarını verdiğin kopya yeni materyali alır ve kendi fiziğini korur.
- Kopyanın yerel değişikliklerini tüm sınıfa vermek için denetçide **Ana prefabı güncelle** düğmesini kullan. Bu işlem ortak sınıf sürümünü artırır. Sahnenin geri alma geçmişi ortak sürümü geri almaz.
- **Bağı kopar** nesneyi mevcut değerleriyle bağımsız hale getirir. Aynı projede bağlı nesneler varken prefab kartını silemezsin. Proje kartını kaldırmak ortak sınıfı silmez.

## Kayıt ve taşıma

Aynı site ve tarayıcı profilindeki açık sahneler değişiklik bildirimi alır. Kapalı sahneler yeniden açıldığında güncel sürümü alır. Eski bir sınıf taslağı yeni sürümün üzerine yazılamaz. Proje kaynak sınırları aşılırsa ilgili sahne son geçerli sürümünü korur.

`.poyproj` dosyası sınıfın o andaki tanımını ve bağlantıları taşır. Bir sınıfı ayrı taşımak için karttan `.poyasset` indir. **Ortak raf** veya dosya ile tamamen bağımsız bir nesne istiyorsan önce **Nesne kopyası** oluştur. Oyun çıktısı `.poygame` her nesnenin etkin bileşenlerini içerir. Daha önce dışa aktarılan oyuna yeni sürümü vermek için yeniden dışa aktar.

Bu sürüm tek nesneli sınıfları destekler. Oyuncu nesnesi, iç içe prefablar, alt sınıf zincirleri ve cihazlar arası bulut eşitlemesi kapsam dışındadır.
