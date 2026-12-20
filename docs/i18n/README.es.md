<div align="center">

![Poyraz Engine, ilustración conceptual de un faro sobre una costa en 3D](../assets/poyraz-engine.jpg)

**Motor de juegos 3D de código abierto con editor visual y reproductor en el navegador.**

[English](../../README.md) · [Türkçe](README.tr.md) · **Español**

[15 ejemplos](../../examples/README.md) · [Hoja de ruta](#plataformas-y-comunidad) · [Contribuir](../../CONTRIBUTING.md)

</div>

Con **Poyraz Studio** puedes construir un escenario, ajustar sus reglas y exportarlo para jugar en **Poyraz Arcade**. Conserva el proyecto editable para hacer nuevas versiones. El flujo local funciona sin cuenta ni servicios de IA.

| Editar en Studio | Jugar en Arcade |
|:---:|:---:|
| ![Isla de Crystal Valley con sus objetos y herramientas](../assets/crystal-studio.jpg) | ![El mismo juego con controles táctiles emulados en el navegador](../assets/island-touch.jpg) |
| [Proyecto de Crystal Valley](../../examples/Crystal-Valley.poyproj) | [Juego de Crystal Valley](../../examples/Crystal-Valley.poygame) |

## Plataformas y comunidad

![Hoja de ruta de Poyraz Engine. Hoy se crea en el navegador. Los próximos objetivos son jugar en varios dispositivos, crear con ayuda opcional de IA y compartir y adaptar juegos en comunidad.](../assets/roadmap-es.jpg)

El motor usa Three.js y TypeScript e incluye herramientas para terrenos, físicas, vehículos, materiales y reglas visuales. Hay proyectos de Capacitor para Android e iOS. La disponibilidad de las sesiones WebXR depende del dispositivo y del navegador. Consulta la [matriz de pruebas](../platforms.md).

Hoy puedes [compartir un juego](../share-a-game.md) mediante archivos y GitHub. La [hoja de ruta](../../ROADMAP.md) propone crear juegos con ayuda opcional de IA, publicar versiones en una biblioteca comunitaria y adaptarlas con permiso de sus autores. Estas funciones están en fase de diseño.

## Inicio rápido

Necesitas Node.js 24 o posterior, pnpm 10.4.1 y un navegador con WebGL 2.

```sh
git clone https://github.com/salii15/poyraz-engine.git
cd poyraz-engine
pnpm install --frozen-lockfile
pnpm dev
```

Abre [Studio](http://localhost:5173/?lang=es), [Arcade](http://localhost:5173/?player&lang=es) o el [laboratorio XR](http://localhost:5173/?xr&lang=es) en el puerto que indique Vite. Hay seis idiomas disponibles. Algunos controles aún están en inglés y varios ejemplos conservan nombres en turco.

1. En Studio selecciona **Abrir proyecto** y abre `examples/Crystal-Valley.poyproj`. Confirma con **Open Project**.
2. En **World & XR → Game Settings → Target score** cambia 5 por 2 y pulsa Intro.
3. Guarda el proyecto editable. Selecciona **Exportar → Download Package** para descargar el archivo `.poygame`.
4. En Arcade elige **Abrir paquete de juego**. Comprueba que el marcador empieza en **0 / 2**. Consigue dos puntos y alcanza el portal morado.

[Primer juego](../first-game.md) · [Guía WebXR](../xr-ar-vr.md) · [Idiomas](../internationalization.md) · [Ejemplos en TypeScript](../examples.md) · [Licencia MIT](../../LICENSE)
