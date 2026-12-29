# corne-web

Interfaz web para configurar un teclado Corne (crkbd, 42 teclas). Le habla al teclado a través de [corne-cli](https://github.com/flecherdev/corne-cli), que corre en tu PC y expone una API local.

Con ella podés:

- editar teclas y capas viendo el teclado, con deshacer y rehacer;
- aplicar los cambios al teclado en vivo, sin reinstalar el firmware (necesita firmware con VIA);
- armar macros y combos, ajustar tiempos y elegir qué muestran las OLED;
- compilar el firmware y copiarlo a cada mitad.

## Usarla

1. Instalá corne-cli y abrilo, con el teclado enchufado:

   ```bash
   npm install -g corne-cli
   corne serve
   ```

2. Entrá a **https://flecherdev.github.io/corne-web/** con Chrome o Edge.

La página es pública, pero solo le habla al corne-cli de tu PC: tus perfiles y tu teclado no salen de ahí.

En Windows, `corne launcher install` (una sola vez, desde la carpeta de tus perfiles) deja que la página abra corne-cli con un botón. Los cambios en vivo necesitan un firmware con VIA; si no lo tenés, se instala una vez desde la solapa **Firmware**.

### Copia propia

Para usarla sin internet, con Node 22.23.4 o más nuevo:

```bash
npm install
npm run build
corne serve --web dist    # y abrí http://127.0.0.1:4242
```

## Documentación

- [Uso](docs/USO.md): perfiles, qué se aplica en vivo y qué necesita firmware, ñ con AltGr, problemas frecuentes.
- [Arquitectura](docs/ARQUITECTURA.md): cómo está armada y cómo habla con corne-cli.
- [Deploy](docs/DEPLOY.md): GitHub Pages, y una Raspberry Pi con Homer.
- [API de corne-cli](https://github.com/flecherdev/corne-cli/blob/main/docs/tecnica/API_LOCAL.md): el contrato entre los dos proyectos.

## Desarrollo

```bash
npm run dev     # http://127.0.0.1:4321, con `corne serve` abierto en otra terminal
npm run check   # tipos
npm test
```
