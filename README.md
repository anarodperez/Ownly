# Ownly

Ownly es una app móvil en español para organizar la vida por tu cuenta. El centro es el dinero; alrededor se organizan las compras, las comidas y las rutinas. La vivienda tiene su propio apartado.

La app abre en modo local con datos de ejemplo. Guarda los cambios en el dispositivo; al configurar Supabase puedes crear una cuenta y sincronizar la información entre sesiones.

## Requisitos

- Node.js 22.13 o superior
- Expo Go para abrirla en un móvil, o Android Studio con un emulador Android

## Arrancar

```bash
npm install
npx expo start
```

Escanea el QR desde Expo Go o pulsa `a` para abrir un emulador Android.

## Conectar Supabase

1. Copia `.env.example` a `.env` y completa `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` con los datos del proyecto. Estas variables permiten que la app se conecte; no ejecutan cambios de esquema.
2. Instala dependencias (`npm install`), inicia sesión en la CLI (`npx supabase login`) y enlaza el proyecto una vez: `npx supabase link --project-ref <id-del-proyecto>`.
3. El esquema inicial está versionado en [`supabase/migrations`](supabase/migrations). Si ya ejecutaste `setup.sql` manualmente en este mismo proyecto, registra la migración inicial como aplicada una sola vez con `npm run db:baseline`. Esto actualiza el historial de migraciones y no vuelve a ejecutar el SQL. Si todavía no has creado el esquema, omite ese paso y ejecuta `npm run db:push`.
4. Para cada cambio futuro, crea una migración desde este repositorio con `npm run db:new -- nombre_del_cambio`, escribe el SQL en el archivo generado y aplica los cambios con `npm run db:push`. `npm run db:migrations` muestra el estado remoto.
5. Estos comandos solo corren cuando los ejecutas en el terminal; no se lanza SQL al iniciar la app. CLI v3 solicita confirmación antes de modificar la base remota. El arranque normal sigue siendo `npx expo start`.
6. En Supabase, abre **Authentication > URL Configuration** y permite los enlaces de retorno `ownly://**` y `exp://**` (este último es para Expo Go). Después reinicia Expo con `npx expo start --clear`.

La CLI se instala como dependencia de desarrollo (`supabase` 3.4.0); su sesión se guarda localmente y puede pedir la contraseña de base de datos al aplicar migraciones. La app solo usa la clave pública/publishable. Nunca pongas una `service_role` o una secret key en `.env` de Expo. Si tu plantilla personalizada construye manualmente el enlace de confirmación, usa `{{ .RedirectTo }}` para su destino. El SQL aplica RLS a todas las tablas y mantiene privadas las fotos de la vivienda.

## Qué incluye

- Inicio mensual con balance, ingresos, gastos y últimos movimientos.
- Registro de gastos e ingresos por categoría.
- Lista de compra con productos marcables y lista de deseos con precios opcionales.
- Recetas escritas o con enlace a vídeo, tiempo estimado y favoritos.
- Ficha editable de vivienda y galería de fotos desde el móvil.
- Tema claro, oscuro o igual al sistema.
- Persistencia local y sincronización opcional con Supabase Auth, Database y Storage.

La siguiente evolución prioriza el saldo total, los ahorros, las transferencias y los pagos recurrentes; después, un inventario enlazado con la compra, el calendario y el planificador semanal de comidas. Las cifras de ejemplo solo sirven para mostrar la interfaz.
