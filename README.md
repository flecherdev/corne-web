# corne-web

Interfaz web para configurar un teclado Corne (crkbd, 42 teclas). Le habla al teclado a través de [corne-cli](https://github.com/flecherdev/corne-cli), que corre en tu PC y expone una API local.

Con ella podés:

- editar teclas y capas viendo el teclado, con deshacer y rehacer;
- aplicar los cambios al teclado en vivo, sin reinstalar el firmware (necesita firmware con VIA);
- armar macros y combos, ajustar tiempos y elegir qué muestran las OLED;
- compilar el firmware y copiarlo a cada mitad.

## Usarla

Hace falta Node 22.23.4 o más nuevo y corne-cli con el comando `serve`.

```bash
npm install
npm run build
```

Después, desde la carpeta de corne-cli (ahí están tus perfiles):

```bash
npm install
npm run dev -- serve --web ../corne-web/dist
```

Abrí http://127.0.0.1:4242. En Windows, para compilar firmware corré ese comando desde la terminal de QMK MSYS.

## La primera vez

Los cambios en vivo funcionan solo si el teclado ya tiene un firmware con VIA. Si no lo tiene, en **Firmware** marcá *Incluir VIA*, compilá y copialo a las dos mitades. Desde ahí alcanza con **Aplicar al teclado**.

Los macros, combos, pantallas y tiempos van dentro del firmware: si los cambiás hay que compilar y copiar otra vez.

## En la Raspberry Pi

```bash
PI_HOST=usuario@ip-de-la-pi ./deploy/pi.sh   # desde Git Bash en Windows
```

Compila en la PC y levanta un contenedor con los archivos en el puerto 8092. corne-cli sigue corriendo en la PC donde está enchufado el teclado, y tiene que permitir esa dirección:

```bash
npm run dev -- serve --origin http://ip-de-la-pi:8092
```

## Desarrollo

```bash
npm run dev     # http://127.0.0.1:4321, con `corne serve` abierto en otra terminal
npm run check   # tipos
npm test
```

`src/lib` tiene la lógica sin interfaz (acciones de teclas, edición del keymap, historial, cliente de la API) y `src/components` los componentes en Preact. Astro genera un sitio estático. Para apuntar a otra dirección de la API usá `PUBLIC_CORNE_API`. El contrato de la API está en `docs/tecnica/API_LOCAL.md` de corne-cli.
