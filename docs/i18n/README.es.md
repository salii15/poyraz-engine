<div align="center">

![Poyraz Engine — Motor 3D y WebXR de Código Abierto](../assets/hero-banner.jpg)

# Poyraz Engine

**Motor de videojuegos 3D y WebXR (AR/VR) de código abierto, estudio visual y reproductor multiplataforma basado en Three.js y TypeScript.**

[English (Default)](../../README.md) · [Türkçe](README.tr.md) · **Español**

</div>

---

## Visión y Objetivos del Proyecto

**Poyraz Engine** permite diseñar juegos 3D y experiencias espaciales (AR/VR) directamente en el navegador y ejecutarlos en **Web, iOS, Android y visores VR/AR** mediante un único paquete portátil (`.poygame`).

Objetivos principales:
1. **Creación Visual sin Fricción**: **Poyraz Studio** integra esculpido de terrenos, materiales PBR, Blueprints visuales, prefabs y simulador XR de escritorio.
2. **WebXR (AR y VR) de Primera Clase**: Soporte nativo para `immersive-vr` (movimiento suave, teletransporte, giro cómodo de 30°) e `immersive-ar` (passthrough de cámara, detección de superficies hit-test y escala de sobremesa).
3. **Paquetes Portátiles `.poygame`**: Validados con Zod y listos para ejecutarse sin conexión en **Poyraz Arcade**.
4. **Internacionalización Integrada (`i18n`)**: **Inglés (`en`)** por defecto con soporte nativo para **Español (`es`)**, **Turco (`tr`)**, **Alemán (`de`)**, **Francés (`fr`)** y **Japonés (`ja`)**.

---

## Inicio Rápido

```bash
git clone https://github.com/salii15/poyraz-engine.git
cd poyraz-engine
pnpm install --frozen-lockfile
pnpm dev
```

Abre en tu navegador:
- `http://localhost:5173/?lang=es` — **Poyraz Studio** (en español)
- `http://localhost:5173/?player&lang=es` — **Poyraz Arcade**
- `http://localhost:5173/?xr&lang=es` — **Laboratorio Espacial XR (AR / VR)**

---

## Documentación y Hoja de Ruta

- [README Principal (Inglés)](../../README.md)
- [Guía de WebXR (AR y VR)](../xr-ar-vr.md)
- [Guía de Internacionalización (i18n)](../internationalization.md)
- [Ejemplos de Uso](../examples.md)
- [Hoja de Ruta (Roadmap)](../../ROADMAP.md)
- [Guía de Contribución](../../CONTRIBUTING.md)

## Licencia

Distribuido bajo la [Licencia MIT](../../LICENSE).
