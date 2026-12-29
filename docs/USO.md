# Uso

corne-web necesita [corne-cli](https://github.com/flecherdev/corne-cli) 0.11.0 o más nuevo abierto con `corne serve` en la PC que tiene el teclado. Cómo instalarlo está en sus [primeros pasos](https://github.com/flecherdev/corne-cli/blob/main/docs/funcional/PRIMEROS_PASOS.md).

## Abrir corne-cli desde la página

Una página no puede abrir programas por su cuenta. En Windows se habilita una sola vez, desde la carpeta de tus perfiles:

```bash
corne launcher install
```

Desde ahí, si corne-cli está cerrado, la página muestra **Abrir corne-cli**. El navegador pide confirmación y se conecta sola. Se abre una ventana: mientras siga abierta, la página funciona.

- Con `--at-login` arranca con Windows, minimizado, y no hace falta el botón.
- `corne launcher remove` lo deshace.

En macOS y Linux hay que abrir `corne serve` a mano.

## Crear un perfil

La primera vez, y con **Nuevo**, elegís desde dónde empezar:

- **Lo que tiene el teclado ahora**: copia las teclas del Corne conectado. Aparece si el firmware tiene VIA. No trae macros, combos ni ajustes, porque el teclado no los informa.
- **Una copia** del perfil abierto.
- **Un template** de corne-cli. Qué trae cada uno: [TEMPLATES.md](https://github.com/flecherdev/corne-cli/blob/main/docs/funcional/TEMPLATES.md).

Los perfiles son archivos JSON en la carpeta `profiles/` de donde corriste `corne serve`. La web no guarda nada propio, salvo cuál fue el último que abriste.

## Cambiar teclas

Elegí una capa, tocá una tecla y cambiala en la solapa **Tecla**. Arrastrar una sobre otra las intercambia.

| Botón | Qué hace |
|---|---|
| Deshacer, Rehacer (Ctrl + Z, Ctrl + Y) | Recorre los cambios desde que abriste el perfil |
| Guardar (Ctrl + S) | Guarda el perfil en tu PC. No toca el teclado |
| Aplicar al teclado | Guarda y manda las teclas al Corne en el momento. Quedan aunque lo desenchufes |
| Traer sus teclas | Pone en el perfil lo que tiene el teclado. Guardá si querés conservarlo |

## Qué necesita reinstalar el firmware

Aplicar al teclado manda solo las teclas. Lo demás se compila: **macros, combos, tiempos, pantallas OLED y la ñ con AltGr**. Tampoco se pueden aplicar más capas de las que admite el firmware instalado.

En la solapa **Firmware**:

1. Dejá marcado *Incluir VIA*, así después podés cambiar teclas sin repetir esto.
2. **Compilar firmware**. Necesita QMK; en Windows, [QMK MSYS](https://docs.qmk.fm/newbs_getting_started).
3. Desconectá el cable que une las mitades y enchufá una por USB en modo bootloader: doble toque en RESET, o BOOT apretado al enchufar.
4. **Copiar a…** aparece solo cuando la detecta. Repetí con la otra mitad.

## Pantallas

En la solapa **Pantallas**, marcá *Elegir qué muestran las pantallas*. Cada mitad se configura por separado y la vista previa dibuja lo mismo que va a dibujar el teclado, píxel por píxel.

| Muestra | Qué se ve |
|---|---|
| La tecla que tocás | La última tecla o atajo, en letra grande. Con *Mostrar lo que vas escribiendo*, el texto corrido |
| La capa activa | El nombre de la capa |
| La velocidad al escribir | Palabras por minuto |
| Una imagen o un GIF | Un archivo tuyo, a pantalla completa |
| Un texto fijo | Hasta 4 líneas |
| Capa, velocidad y mayúsculas / Capa y última tecla | Varios datos juntos |

- **Letra y tamaño**: hay tres letras, de 16 a 32 px de alto. Con la pantalla *Parada* llega a 48. Lo que no entra se achica solo.
- **Se lee**: *Acostada* es 128 × 32, *Parada* es 32 × 128. Si en el teclado queda al revés, marcá *Darla vuelta*.
- **Imágenes**: la pantalla solo prende o apaga puntos, no tiene grises. Los dibujos con mucho contraste quedan mejor; para fotos, probá *Hacer los grises con puntos*. De un GIF largo se guardan hasta 120 cuadros. Para volver a ajustar una imagen después de cambiar de solapa, elegí el archivo otra vez.
- **Contraseñas**: las teclas se ven también mientras escribís una. *Borrar las teclas después de* limita cuánto quedan.

El cambio se ve recién al reinstalar el firmware en las dos mitades, como explica la sección anterior.

## Ñ y acentos

En **Ajustes**, marcá *Escribir ñ, acentos, ¿ y ¡ con AltGr* y reinstalá el firmware. Necesita Windows con teclado en inglés. Los templates nuevos ya lo traen marcado.

## Problemas frecuentes

- **Falta abrir corne-cli**: `corne serve` no está corriendo, usa otro puerto, o la web está en otra máquina y falta `--origin`. La pantalla muestra el comando exacto.
- **El navegador pregunta por el acceso a la red local**: aceptalo. Sin eso la página no puede hablar con corne-cli.
- **El botón no abre nada**: falta `corne launcher install`, o cambiaste de versión de Node y hay que correrlo otra vez.
- **Safari no conecta**: suele bloquear que una página HTTPS le hable a la PC. Usá Chrome o Edge, o la copia propia.
- **No se detecta un Corne con VIA**: podés editar y guardar igual. Para cambios en vivo, instalá un firmware con VIA y conectá por USB la mitad principal.
- **El perfil cambió fuera de esta página**: lo guardó otra pestaña o corne-cli. Si no tenías cambios, la página muestra la última versión; si tenías, pregunta antes de reemplazarla.
- **No está mi perfil**: `corne serve` está corriendo en otra carpeta. Al arrancar muestra cuál usa.
