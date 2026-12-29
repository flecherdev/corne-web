# corne-web

Interfaz web para configurar un teclado Corne (crkbd, 42 teclas). Le habla al teclado a través de [corne-cli](https://github.com/flecherdev/corne-cli), que corre en tu PC y expone una API local.

Con ella podés:

- editar teclas y capas viendo el teclado, con deshacer y rehacer;
- aplicar los cambios al teclado en vivo, sin reinstalar el firmware (necesita firmware con VIA);
- armar macros y combos, ajustar tiempos y elegir qué muestran las OLED;
- compilar el firmware y copiarlo a cada mitad.

## Usarla

Hace falta Node 22.23.4 o más nuevo y corne-cli 0.9.0 o más nuevo.

```bash
npm install -g corne-cli
npm install
npm run build
```

Después, desde la carpeta donde querés tener tus perfiles:

```bash
corne serve --web ruta/a/corne-web/dist
```

Abrí http://127.0.0.1:4242. En Windows, para compilar firmware corré ese comando desde la terminal de QMK MSYS.

Los cambios en vivo funcionan si el teclado ya tiene un firmware con VIA. Si no, instalalo una vez desde la solapa **Firmware**.

## Documentación

- [Uso](docs/USO.md): perfiles, qué se aplica en vivo y qué necesita firmware, ñ con AltGr, problemas frecuentes.
- [Arquitectura](docs/ARQUITECTURA.md): cómo está armada y cómo habla con corne-cli.
- [Deploy en una Raspberry Pi](docs/DEPLOY.md): publicarla en tu red y agregarla a Homer.
- [API de corne-cli](https://github.com/flecherdev/corne-cli/blob/main/docs/tecnica/API_LOCAL.md): el contrato entre los dos proyectos.

## Desarrollo

```bash
npm run dev     # http://127.0.0.1:4321, con `corne serve` abierto en otra terminal
npm run check   # tipos
npm test
```
