# Lío — versión para GitHub Pages

Editor de Word, Excel, PowerPoint y PDF, instalable (PWA).
Aquí van solo nuestros cambios; la base (ranuts/document) se descarga al compilar.

## Publicarlo

1. En GitHub crea un repositorio **público** llamado exactamente `TU-USUARIO.github.io`,
   con tu nombre de usuario. Con otro nombre la app no funciona.
   Si ya tienes uno con ese nombre, no lo reemplaces: ahí vive otra página tuya.
2. En **Settings → Pages → Source** elige **GitHub Actions**.
3. Descomprime el ZIP y sube su contenido con **Add file → Upload files**.
   La rama debe llamarse `main`.
4. Revisa que en el repositorio aparezca la carpeta `.github`. Si no aparece:
   **Add file → Create new file**, escribe de nombre `.github/workflows/publicar.yml`
   y pega adentro el contenido de `publicar.yml.txt`.
5. En la pestaña **Actions** espera a que "Publicar Lío" quede en verde.
   Tu app queda en `https://TU-USUARIO.github.io/`

## Instalarlo

- Android (Chrome): menú ⋮ → **Instalar aplicación**.
- Computadora (Chrome o Edge): icono de instalar en la barra de direcciones.

## Para usarlo sin internet

Con internet, crea una vez un documento, una hoja y una presentación.

## Cuidado

- Trabaja sobre copias de tus archivos importantes.
- Licencia AGPL-3.0: si compartes o vendes tu versión, su código debe estar disponible.
