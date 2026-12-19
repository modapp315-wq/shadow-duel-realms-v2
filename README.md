# Shadow Duel Realms

Juego web inspirado en duelos de cartas, creado con React y TypeScript.

## Desarrollo

```bash
npm install
npm run dev
```

## Tienda y guardado compartido

Las compras de cartas iniciales, la colección y el saldo local funcionan en el navegador. El catálogo compartido, los mazos sincronizados y las recompensas compartidas requieren una instancia de Supabase:

1. Crea un proyecto de Supabase y habilita el acceso anónimo en **Authentication → Sign In / Providers**.
2. Ejecuta [`supabase/setup.sql`](supabase/setup.sql) en el SQL Editor del proyecto.
3. En los ajustes del repositorio GitHub, define la variable de Actions `VITE_SUPABASE_URL` y el secreto `VITE_SUPABASE_ANON_KEY` con los datos del proyecto. Solo se usa la clave pública anon/publishable; nunca agregues la service-role key.
4. Ejecuta el workflow **Deploy to GitHub Pages**. El workflow compila el sitio con esas variables y publica `docs`.

El creador de cartas y la tienda aparecen como opciones independientes en el menú, y el creador está disponible para todos los jugadores. Los jugadores anónimos conservan su perfil y mazo en el navegador donde iniciaron sesión; las cartas publicadas en la tienda sí son visibles para todos. Cualquier jugador puede editar las publicaciones activas y las cartas base compartidas, incluidos sus metadatos, precio e ilustración; no hay moderación y los cambios se aplican inmediatamente. Solo los administradores pueden añadir o retirar cartas base; cada jugador puede retirar sus propias publicaciones. Retirar una publicación la oculta de la tienda sin eliminar las copias ya compradas. Las cartas base del catálogo se guardan en Supabase y se comparten entre la tienda, los duelos y los mazos.

Para añadir o retirar cartas base, asigna `"role": "admin"` en `app_metadata` al usuario correspondiente desde **Authentication → Users** en el Dashboard de Supabase. Si el proyecto ya tenía una configuración anterior, vuelve a ejecutar `supabase/setup.sql` para aplicar las políticas RLS de edición pública. Los permisos de administrador se validan con el JWT; no uses `user_metadata` para autorizar administradores. El cliente solo usa la clave pública anon/publishable, nunca una clave `service_role`.

Al publicar o reemplazar una ilustración se conserva el archivo JPEG y sus dimensiones originales (máximo 15 MB); no se extrae automáticamente texto o estadísticas de la imagen. El cliente del juego no puede demostrar criptográficamente una victoria, así que las recompensas de monedas son una función de prototipo y no una economía resistente a trampas.
