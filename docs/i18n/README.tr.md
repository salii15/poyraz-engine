<div align="center">

![Poyraz Engine — Açık Kaynak 3B & WebXR Oyun Motoru](../assets/hero-banner.jpg)

# Poyraz Engine

**Three.js ve TypeScript tabanlı açık kaynak 3B & WebXR (AR/VR) oyun motoru, görsel stüdyo ve çok platformlu oynatıcı.**

[English (Default)](../../README.md) · **Türkçe** · [Español](README.es.md)

</div>

---

## Proje Vizyonu ve Hedefleri

**Poyraz Engine**, tarayıcı üzerinde sıfır kurulumla 3B ve uzamsal (AR/VR) oyunlar tasarlayıp tek bir taşınabilir paketle **Web, iOS, Android, VR ve AR başlıklarında** çalıştırmayı hedefleyen açık kaynaklı bir oyun motoru platformudur.

Temel hedeflerimiz:
1. **Tarayıcıda Tam Donanımlı Görsel Stüdyo**: **Poyraz Studio** ile arazi şekillendirme, PBR materyal düzenleme, görsel Blueprint olay akışları, prefab sınıfları ve canlı AR/VR önizleme.
2. **Yerleşik WebXR (AR & VR) Desteği**: `immersive-vr` (oda ölçeği, ışınlanma, analog hareket, 30° konfor dönüşü) ve `immersive-ar` (kamera passthrough, yüzey hit-test yerleştirme, masaüstü AR ölçeği).
3. **Taşınabilir `.poygame` Paketleri**: Zod şemasıyla doğrulanmış oyun paketleri **Poyraz Arcade** ile Web, iOS ve Android üzerinde çevrimdışı çalışır.
4. **Çok Dilli Açık Kaynak Topluluğu**: Varsayılan dil **İngilizce (`en`)** olup **Türkçe (`tr`)**, **İspanyolca (`es`)**, **Almanca (`de`)**, **Fransızca (`fr`)** ve **Japonca (`ja`)** dil desteği yerleşiktir.

---

## Hızlı Başlangıç

```bash
git clone https://github.com/salii15/poyraz-engine.git
cd poyraz-engine
pnpm install --frozen-lockfile
pnpm dev
```

Tarayıcıda açabileceğiniz adresler:
- `http://localhost:5173/?lang=tr` — **Poyraz Studio** (Türkçe arayüzle)
- `http://localhost:5173/?player&lang=tr` — **Poyraz Arcade** oynatıcı
- `http://localhost:5173/?xr&lang=tr` — **Uzamsal XR Lab (AR / VR)** demosu
- `http://localhost:5173/?carrier` — **Poyraz 07** uçak gemisi uçuş demosu

---

## Örnek Kullanım

### WebXR (AR / VR) Başlatma

```ts
import { Engine } from '@platform/engine'
import { spatialLab } from '@platform/runtime/presets'
import { World } from '@platform/runtime/world'

const world = new World(spatialLab(), false)
const engine = new Engine(canvas, world, { stats: () => {}, error: console.error })
await engine.start()

const caps = await engine.xr.detectCapabilities()
if (caps.vr) await engine.xr.enterVR()
if (caps.ar) await engine.xr.enterAR()
```

### Çoklu Dil (i18n) Kullanımı

```ts
import { registerMessages, setLocale, t } from '@platform/engine/i18n'

registerMessages({
  en: { 'ui.start': 'Start Adventure' },
  tr: { 'ui.start': 'Maceraya Başla' },
  es: { 'ui.start': 'Comenzar Aventura' },
})

setLocale('tr')
console.log(t('ui.start')) // "Maceraya Başla"
```

---

## Dökümantasyon ve Yol Haritası

- [Ana README (İngilizce)](../../README.md)
- [WebXR (AR & VR) Rehberi](../xr-ar-vr.md)
- [Çoklu Dil (i18n) Rehberi](../internationalization.md)
- [Örnek Kullanımlar](../examples.md)
- [Yol Haritası (Roadmap)](../../ROADMAP.md)
- [Katkı Rehberi (Contributing)](../../CONTRIBUTING.md)

## Lisans

[MIT Lisansı](../../LICENSE) ile açık kaynak olarak sunulmaktadır.
