# Lío

Editor de Word, Excel, PowerPoint y PDF, instalable (PWA).
Aquí van solo nuestros cambios; GitHub descarga la base (ranuts/document),
la compila y crea el `index.html`. Por eso no aparece en este repositorio.

## Publicarlo

1. **Settings → Pages → Source**: elige **GitHub Actions**.
2. Sube el contenido del ZIP con **Add file → Upload files**.
3. **Add file → Create new file**, nombre `.github/workflows/publicar.yml`,
   y pega el contenido de `publicar.yml.txt`. Pulsa **Commit changes**.
4. En **Actions** espera a que "Publicar Lío" quede en verde.

La dirección es `https://TU-USUARIO.github.io/NOMBRE-DEL-REPOSITORIO/`

## Para usarlo sin internet

En **Ajustes → Usar sin internet**, toca **Preparar** una vez (mejor con Wi-Fi).

## Fuentes propias

En **Ajustes → Mis fuentes** se agregan archivos .ttf. Quedan solo en ese dispositivo.

## Cuidado

- Trabaja sobre copias de tus archivos importantes.
- Licencia AGPL-3.0: si compartes o vendes tu versión, su código debe estar disponible.
