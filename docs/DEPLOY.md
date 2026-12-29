# Deploy en una Raspberry Pi

El sitio es estático: en la Pi corre solo nginx, en un contenedor. corne-cli sigue en la PC que tiene el teclado.

## Requisitos

- En la PC: Node con npm, y Git Bash si es Windows. No importa si tu Node es más viejo que el que pide Astro: el script usa el 22.23.4 con `npx`.
- En la Pi: Docker con `docker compose`, y acceso por SSH con clave.

## Subirlo

```bash
PI_HOST=usuario@192.168.1.10 ./deploy/pi.sh
```

Compila en la PC, porque una Pi con poca memoria puede colgarse, copia `dist` y levanta el contenedor `corne-web` en el puerto **8092**. Para actualizar, corré lo mismo. `PI_DIR` cambia la carpeta, que por defecto es `~/corne-web`.

Para usar otro puerto, cambialo en `deploy/docker-compose.yml`.

## Usarlo

En la PC del teclado, con la dirección exacta que abrís en el navegador:

```bash
corne serve --origin http://192.168.1.10:8092
```

Sin `--origin`, corne-cli rechaza los pedidos. Es a propósito: la API puede instalar firmware, y si no lo controlara cualquier página abierta podría usarla.

## Agregarlo a Homer

Hacé una copia del `config.yml` de Homer y sumá esto en el grupo que quieras. Los cambios se ven al recargar.

```yaml
- name: "Configurador Corne"
  subtitle: "Teclado Corne"
  icon: "fas fa-keyboard"
  url: "http://192.168.1.10:8092"
```

## Problemas

- **La página abre pero no conecta**: falta `corne serve`, o `--origin` no coincide con la dirección (protocolo, IP y puerto).
- **Funcionaba y dejó de conectar tras actualizar Chrome**: los navegadores están restringiendo que una página `http://` de la red local le hable a `127.0.0.1`. Revisá el permiso de red local del sitio. Si no alcanza, abrí la web desde la misma PC con `corne serve --web dist`.
- **Ver el estado**: `ssh usuario@192.168.1.10 'cd corne-web && docker compose ps && docker compose logs --tail 50'`.
