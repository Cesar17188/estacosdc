# 🥃 Estancos Distilling Company (EstancosDC)

Plataforma web oficial y sistema de gestión integral de **Estancos Distilling Company**, destilería artesanal ecuatoriana premium ubicada a 2500 msnm en la cordillera de los Andes (Quito / Valle de los Chillos, Ecuador).

El proyecto combina un portal de comercio electrónico para destilados de alta gama, un sistema de reservas para enoturismo andino, contenidos culturales de cata y coctelería, y un panel administrativo completo (CRM / Backoffice) con autenticación y base de datos en tiempo real mediante **Supabase**.

---

## ✨ Características Principales

### 🛒 Boutique & E-Commerce
- **Catálogo de Espíritus Premium:** Ron Añejo (Ron Legarda), Whisky Single Malt (Real Audiencia) y Whiskey estilo Bourbon andino (Chillos Valley Grain & Collectionist).
- **Carrito Reactivo con Signals:** Manejo de estado fluido y reactivo con persistencia local y sincronización con checkout.
- **Flujo de Checkout y Pedidos:** Procesamiento de órdenes y registro en base de datos.

### 🗺️ Enoturismo y Reservas
- **Tours y Catas en Destilería:** Reserva guiada para la sala de alambiques, bodegas de maduración y catas con maestros rommeliers.
- **Calendario Interactivo:** Integración con `@fullcalendar/angular` para selección de fechas y visualización de disponibilidad.

### 🍸 Cultura, Procesos y Coctelería
- **Historias y Maestros Destiladores:** Información detallada sobre los fundadores y certificaciones de la Asociación Iberoamericana de Ronmeliers (AIR) y The Whisky Ambassador Programme (UK).
- **Recetario y Maridajes:** Guías de cócteles de autor, notas de cata y maridajes sugeridos.
- **Galería Audiovisual:** Muestra visual de las instalaciones, barricas y procesos andinos.

### 🔒 Panel de Administración (Backoffice / CRM)
- **Acceso Protegido:** Autenticación segura mediante Supabase Auth y Angular Functional Route Guards (`authGuard`).
- **Dashboard de Métricas:** Resumen de pedidos, ventas, clientes e indicadores operativos.
- **Gestión de Catálogo y Stock:** Control de productos, imágenes y precios.
- **Gestión de Reservas y Calendario:** Planificación y administración de visitas turísticas.
- **Gestión de Empresas y Prospectos:** Módulo B2B y seguimiento de prospectos comerciales.
- **Gestión de Contenidos:** Administración de recetas de coctelería y galería multimedia.

### ⚡ Rendimiento, SEO y AEO
- **Server-Side Rendering (SSR):** Optimización para motores de búsqueda y tiempos de carga ultra rápidos con Angular SSR y Express 5.
- **Optimización Semántica de IA (AEO):** Archivo [`llms.txt`](./src/llms.txt) integrado con tripletas semánticas y metadatos estructurados OpenGraph / JSON-LD.
- **PWA (Progressive Web App):** Soporte offline y caché inteligente mediante `@angular/service-worker`.

---

## 🛠️ Stack Tecnológico

| Capa | Tecnología |
| :--- | :--- |
| **Frontend** | Angular 21 (Standalone Components, Signals, Control Flow `@if`/`@for`) |
| **Backend as a Service** | Supabase (PostgreSQL, Auth, Storage, Row Level Security) |
| **SSR & Servidor** | Angular SSR + Express 5 |
| **Calendario** | FullCalendar (`@fullcalendar/angular`, daygrid, timegrid, interaction) |
| **Estilos & UI** | SCSS modular, diseño responsive luxury (paleta oscura, cobre y oro) |
| **PWA** | Angular Service Worker (`@angular/service-worker`) |
| **Testing** | Vitest + jsdom |
| **Lenguaje** | TypeScript ~5.9.2 |

---

## 📁 Estructura del Proyecto

```text
estacosdc/
├── src/
│   ├── app/
│   │   ├── admin/             # Panel administrativo (CRM, dashboard, reservas, pedidos, etc.)
│   │   ├── components/        # Componentes UI reutilizables (hero, spirits, endorsements, galeria, etc.)
│   │   ├── guards/            # Route Guards funcionales (auth-guard)
│   │   ├── pages/             # Vistas principales públicas (home, tienda, visitas, cart, checkout, etc.)
│   │   ├── services/          # Servicios globales (Supabase, Cart, etc.)
│   │   ├── shared/            # Componentes compartidos (header, footer, navbars)
│   │   ├── app.config.ts      # Configuración de la aplicación cliente
│   │   ├── app.config.server.ts # Configuración de SSR
│   │   └── app.routes.ts      # Definición de rutas públicas y carga modular
│   ├── llms.txt               # Documento semántico para modelos de lenguaje e indexación IA
│   ├── server.ts              # Servidor Express para Angular SSR
│   └── styles.scss            # Estilos globales y tokens de diseño
├── public/                    # Archivos estáticos, iconos y assets públicos
├── agents.md                  # Reglas y directrices de arquitectura para Agentes de IA
└── angular.json               # Configuración del workspace de Angular
```

---

## 📋 Requisitos Previos

- [Node.js](https://nodejs.org/) (versión 20.x o superior recomendada)
- [npm](https://www.npmjs.com/) (versión 10.x o superior)

---

## 🚀 Instalación y Ejecución Local

1. **Clonar el repositorio e instalar dependencias:**
   ```bash
   git clone <url-del-repositorio>
   cd estacosdc
   npm install
   ```

2. **Configurar variables de entorno:**
   Crea o verifica el archivo `.env.local` o tu configuración de entorno con las credenciales de Supabase:
   ```env
   SUPABASE_URL=https://tu-proyecto.supabase.co
   SUPABASE_ANON_KEY=tu-anon-key
   ```

3. **Iniciar servidor de desarrollo:**
   ```bash
   npm start
   ```
   Abre tu navegador en [http://localhost:4200/](http://localhost:4200/).

4. **Ejecutar Pruebas Unitarias:**
   ```bash
   npm test
   # o directamente con Vitest:
   npx vitest run
   ```

5. **Construir para Producción:**
   ```bash
   npm run build
   ```

6. **Ejecutar el Servidor SSR en Local:**
   ```bash
   npm run serve:ssr:estacosdc
   ```

---

## 🤖 Guía para Agentes de IA

Si estás utilizando asistentes de IA o agentes autónomos para desarrollar en este proyecto, consulta [`agents.md`](./agents.md) para conocer las pautas de arquitectura, manejo de estado con Signals, compatibilidad con SSR y convenciones de código obligatorias.
