# Portfolio + Admin (Node.js)

Este proyecto incluye:
- Portfolio publico en `/`
- Panel de administracion en `/admin/login`

## Importante sobre GitHub
GitHub por si solo **no ejecuta Node.js**. Si usas GitHub Pages, el panel admin no funciona.

Para que funcione el panel, usa:
- GitHub para guardar el codigo
- Render (u otro hosting Node) para ejecutar el servidor

## Deploy recomendado: Render
1. Sube este proyecto a GitHub.
2. En Render, elige **New + > Blueprint** y conecta tu repo.
3. Render detecta `render.yaml` y crea el servicio web automaticamente.
4. En Render, configura variables de entorno:
   - `ADMIN_USER`
   - `ADMIN_PASS`
   - `SESSION_SECRET`
5. Espera el deploy y abre tu URL publica.
6. Entra al panel con: `https://tu-dominio.onrender.com/admin/login`

## Variables de entorno (local)
Crea un archivo `.env` (no se sube a GitHub):

```env
PORT=3000
ADMIN_USER=tu_usuario
ADMIN_PASS=tu_password_segura
SESSION_SECRET=una_frase_larga_unica
```

## Ejecutar local
```bash
npm install
npm start
```

## Nota de persistencia
Actualmente los proyectos se guardan en `data/projects.json` y las imagenes en `public/assets/images/uploads`.
En algunos hostings estos archivos pueden perderse al redeploy/reinicio si no usas almacenamiento persistente.
