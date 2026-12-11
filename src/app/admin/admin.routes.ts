import { Routes } from '@angular/router';
import { AdminLayout } from './admin-layout/admin-layout';
import { AdminLogin } from './admin-login/admin-login';
import { Dashboard } from './dashboard/dashboard';
import { Pedidos } from './pedidos/pedidos';
import { Catalogo } from './catalogo/catalogo';
import { AdminEspirituosos } from './admin-espirituosos/admin-espirituosos';
import { AdminCatas } from './admin-catas/admin-catas';
import { Empresas } from './empresas/empresas';
import { AdminProspectos } from './admin-prospectos/admin-prospectos';
import { Reservas } from './reservas/reservas';
import { AdminGaleria } from './admin-galeria/admin-galeria'; // <-- IMPORTAMOS EL COMPONENTE DE GALERÍA, aunque no lo usemos aún en las rutas, lo tendremos listo para cuando lo necesitemos
import { AdminCocteleria } from './admin-cocteleria/admin-cocteleria'; // <-- IMPORTAMOS EL COMPONENTE DE COCTELERÍA, aunque no lo usemos aún en las rutas, lo tendremos listo para cuando lo necesitemos
import { Calendario } from './calendario/calendario';
import { authGuard } from '../guards/auth-guard'; // <-- IMPORTAMOS EL GUARD


export const ADMIN_ROUTES: Routes = [
  {
    // La pantalla de login NO usa el admin-layout (es pantalla completa)
    path: 'login',
    component: AdminLogin
  },
  {
    // Todas las demás pantallas SÍ usan el admin-layout (con el menú lateral)
    path: '',
    component: AdminLayout,
    canActivate: [authGuard], // <-- ¡MAGIA! Esto protege esta ruta y TODAS sus hijas
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard',
        component: Dashboard,
        title: 'Admin Dashboard | Estancos',
        data: {
          description: 'Visión general de ventas, pedidos, clientes y estadísticas clave de Estancos Distilling Co.'
        }
      },
      { path: 'pedidos',
        component: Pedidos,
        title: 'Gestión de Pedidos | Estancos',
        data: {
          description: 'Consulta y gestiona todos los pedidos realizados por los clientes.'
        }
      },
      { path: 'espirituosos',
        component: AdminEspirituosos,
        title: 'Gestión de Espirituosos (Rones y Whiskys) | Estancos',
        data: {
          description: 'Administra los rones y whiskys artesanales, precios por botella/caja y notas de cata.'
        }
      },
      { path: 'merchandising',
        component: Catalogo,
        title: 'Gestión de Merchandising | Estancos',
        data: {
          description: 'Administra los productos de merchandising, cristalería, indumentaria y accesorios.'
        }
      },
      { path: 'catalogo',
        redirectTo: 'merchandising',
        pathMatch: 'full'
      },
      { path: 'catas',
        component: AdminCatas,
        title: 'Gestión de Catas y Experiencias | Estancos',
        data: {
          description: 'Administra las catas en la destilería y fuera de la destilería con maridaje.'
        }
      },
      { path: 'empresas',
        component: Empresas,
        title: 'Gestión de Empresas | Estancos',
        data: {
          description: 'Consulta y gestiona la información de las empresas asociadas a Estancos Distilling Co.'
        }
      },
      { path: 'prospectos',
        component: AdminProspectos,
        title: 'Gestión de Prospectos | Estancos',
        data: {
          description: 'Administra los prospectos de redes sociales interesados en Estancos Distilling Co.'
        }
      },
      { path: 'reservas',
        component: Reservas,
        title: 'Gestión de Reservas | Estancos',
        data: {
          description: 'Consulta y gestiona todas las reservas realizadas por los clientes.'
        }
      },
      { path: 'galeria',
        component: AdminGaleria,
        title: 'Gestión de Galería | Estancos',
        data: {
          description: 'Administra las imágenes de la galería de Estancos Distilling Co.'
        }
      },
      { path: 'cocteleria',
        component: AdminCocteleria,
        title: 'Gestión de Coctelería | Estancos',
        data: {
          description: 'Administra las recetas de cocteles de Estancos Distilling Co.'
        }
      },
      { path: 'calendario',
        component: Calendario,
        title: 'Calendario de Operaciones | Estancos',
        data: {
          description: 'Calendario de Operaciones de Estancos Distilling Co.'
        }
      }
      // { path: 'ventas', component: VentasComponent },
    ]
  }
];
