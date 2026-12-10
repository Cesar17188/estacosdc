# 🤖 Directrices y Convenciones para Agentes de IA (agents.md)

Este documento contiene las reglas de arquitectura, convenciones de desarrollo y directrices técnicas para **Estancos Distilling Company (EstancosDC)**. Los agentes de IA, asistentes de código y desarrolladores deben seguir estrictamente estas pautas al generar, modificar o refactorizar código en este repositorio.

---

## 🛠️ 1. Stack Tecnológico & Versiones

- **Framework Frontend:** Angular 21 (Componentes Standalone exclusivamente).
- **Reactividad:** Angular Signals (`signal`, `computed`, `effect`, `model`, `toSignal`, `toObservable`).
- **Control Flow:** Sintaxis moderna de plantillas (`@if`, `@else`, `@for`, `@empty`, `@switch`, `@case`, `@let`).
- **Backend as a Service (BaaS):** Supabase (`@supabase/supabase-js`) con PostgreSQL, Supabase Auth, Storage y RLS.
- **Server-Side Rendering (SSR):** Angular SSR + Express 5 (`@angular/ssr`, `server.ts`, `app.routes.server.ts`).
- **PWA:** Service Workers de Angular (`@angular/service-worker`, `ngsw-config.json`).
- **Calendario & Reservas:** FullCalendar (`@fullcalendar/angular`, `@fullcalendar/daygrid`, `@fullcalendar/timegrid`, `@fullcalendar/interaction`).
- **Testing:** Vitest con `@angular/build` y `jsdom`.
- **Estilos:** SCSS modular con estética *Luxury Craft Spirits* (paleta oscura, ámbar, cobre y dorado).
- **Semántica & AEO:** `src/llms.txt` con tripletas semánticas y Schema.org JSON-LD.

---

## 📁 2. Arquitectura de Carpetas y Organización

```text
src/
├── app/
│   ├── admin/                 # Módulo de Backoffice / CRM protegido
│   │   ├── admin-layout/      # Layout principal con navegación lateral
│   │   ├── admin-login/       # Pantalla de autenticación
│   │   ├── dashboard/         # Métricas generales y KPIs
│   │   ├── pedidos/           # Gestión de pedidos de e-commerce
│   │   ├── reservas/          # Gestión de tours y catas
│   │   ├── calendario/        # Vista operativa con FullCalendar
│   │   ├── catalogo/          # Mantenimiento de productos y precios
│   │   ├── empresas/          # Gestión B2B y aliados comerciales
│   │   ├── admin-prospectos/  # Seguimiento de leads / prospectos
│   │   ├── admin-galeria/     # Administración de fotos y multimedia
│   │   ├── admin-cocteleria/  # Administración de recetas de cocteles
│   │   └── admin.routes.ts    # Rutas hijas del panel administrativo
│   ├── components/            # Componentes UI reutilizables (hero, spirits, etc.)
│   ├── guards/                # Route Guards funcionales (auth-guard.ts)
│   ├── pages/                 # Páginas públicas (home, tienda, visitas, cart, checkout, etc.)
│   ├── services/              # Servicios singleton (SupabaseService, CartService)
│   ├── shared/                # Componentes globales (Header, Footer, Dialogs)
│   ├── app.config.ts          # Proveedores globales de Angular
│   ├── app.config.server.ts   # Proveedores específicos para SSR
│   ├── app.routes.ts          # Rutas principales con metadatos SEO
│   └── app.ts                 # Componente raíz
├── llms.txt                   # Información estructurada de negocio para LLMs / AEO
├── server.ts                  # Servidor Express para Angular SSR
└── styles.scss                # Estilos globales y variables de diseño
```

---

## 📐 3. Convenciones y Reglas de Código

### 3.1. Angular Standalone y Plantillas Modernas
- **Cero `NgModule`:** Todos los componentes, directivas y pipes deben ser `standalone: true` (por defecto en Angular 21).
- **Imports Explícitos:** Importar solo los componentes, directivas y módulos necesarios en la propiedad `imports` del decorador `@Component`.
- **Nuevo Control Flow:** Usar siempre `@if`, `@else`, `@for (item of items; track item.id)`, `@empty`, `@switch`, `@let`. **No utilizar `*ngIf`, `*ngFor` ni `*ngSwitch`**.
- **Inyección de Dependencias:** Usar la función `inject()` en lugar de la inyección en el constructor:
  ```typescript
  // ✅ Recomendado
  private readonly supabase = inject(SupabaseService);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  ```

### 3.2. Reactividad con Signals
- **Estado de Componentes:** Utilizar `signal()` para propiedades mutables, `computed()` para valores derivados y `effect()` para efectos secundarios cuando sea necesario.
- **Carrito y Estado Global:** El estado compartido (como el carrito de compras en `CartService`) debe exponer señales de solo lectura (`asReadonly()`) para evitar mutaciones directas fuera del servicio.

### 3.3. Compatibilidad Estricta con SSR (Server-Side Rendering)
- **Acceso Seguro a APIs del Navegador:** Está prohibido acceder directamente a `window`, `document`, `localStorage`, `sessionStorage` o `navigator` durante la fase de inicialización o renderizado en el servidor.
- **Validación de Plataforma:**
  ```typescript
  import { isPlatformBrowser } from '@angular/common';
  import { inject, PLATFORM_ID } from '@angular/core';

  const platformId = inject(PLATFORM_ID);

  if (isPlatformBrowser(platformId)) {
    // Código que accede a localStorage, window o APIs del DOM
  }
  ```
- **Llamadas Asíncronas en SSR:** Asegurar que las llamadas de datos iniciales en el servidor no bloqueen indefinidamente la respuesta HTTP y cuenten con manejo de excepciones.

### 3.4. Integración con Supabase y Gestión de Datos
- **Encapsulación:** Todas las consultas a tablas, almacenamiento (Storage) y autenticación deben residir dentro de `src/app/services/supabase.ts`. Los componentes no deben invocar directamente al cliente de Supabase.
- **Modelos e Interfaces:** Definir interfaces TypeScript precisas para cada entidad (`Product`, `Order`, `Reservation`, `Lead`, `Company`, `Cocktail`, etc.).
- **Manejo de Errores:** Envolver las operaciones asíncronas con bloques `try/catch` y proveer mensajes claros de error y retroalimentación al usuario (toasts, alertas o dialogs).

### 3.5. Seguridad y Rutas Administrativas
- **Functional Guards:** Proteger rutas privadas usando `canActivate: [authGuard]`.
- **Carga Diferida (Lazy Loading):** Todas las páginas públicas y el módulo administrativo deben cargarse mediante `loadComponent` o `loadChildren` en `app.routes.ts` para optimizar el bundle inicial.
- **Metadatos SEO/AEO:** Cada ruta debe declarar su propiedad `title` y objeto `data` con `description` y `ogImage`.

### 3.6. Estética y Diseño Visual (Design System)
- **Temática:** Identidad visual premium de destilería artesanal andina.
  - Paleta: Tonos oscuros profundos (carbón, grafito), acentos en cobre, ámbar y dorado envejecido.
  - Tipografías: Fuentes limpias y sofisticadas con jerarquía visual marcada.
  - Elementos UI: Tarjetas con bordes sutiles, microanimaciones suaves, glassmorphism controlado y diseño 100% responsivo para móviles y escritorio.
- **Accesibilidad:** Uso de atributos semánticos HTML5, textos alternativos en imágenes (`alt`) y contraste legible.

---

## 🧪 4. Testing y Calidad

- **Framework de Pruebas:** Vitest configurado con entorno `jsdom`.
- **Pruebas de Componentes:** Validar renderizado básico, inyección de dependencias mockeadas y reactividad de señales.
- **Uso de Mocks:** Mockear `SupabaseService` y llamadas asíncronas en los archivos `.spec.ts` para pruebas rápidas y deterministas.

---

## ⚡ 5. Comandos de Referencia Rápida

```bash
# Servidor de desarrollo cliente
npm start

# Compilación de producción (cliente + SSR)
npm run build

# Ejecución de pruebas unitarias
npx vitest run

# Servidor SSR en local
npm run serve:ssr:estacosdc
```

---

## 📝 6. Optimización para IA y Motores Semánticos (AEO)

- Si se agregan nuevos licores, experiencias turísticas, acreditaciones o recetas de autor, actualizar también el archivo [`src/llms.txt`](./src/llms.txt) para mantener la sincronización con los motores de indexación de IA.
