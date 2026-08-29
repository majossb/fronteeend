import { Routes } from '@angular/router';
import { LoginComponent } from './auth/login/login';
import { RecuperarContrasenaComponent } from './auth/recuperar-contrasena/recuperar-contrasena';
import { RestablecerContrasenaComponent } from './auth/restablecer-contrasena/restablecer-contrasena';
import { DashboardComponent } from './super-usuario/dashboard/dashboard';
import { EmpresasComponent } from './super-usuario/empresas/empresas';
import { SuscripcionesComponent } from './super-usuario/suscripciones/suscripciones';
import { PanelLayoutComponent } from './panel/panel-layout/panel-layout';
import { AgendaComponent } from './panel/agenda/agenda';
import { PacientesComponent } from './panel/pacientes/pacientes';
import { PacienteDetalleComponent } from './panel/pacientes/paciente-detalle/paciente-detalle';
import { PerfilComponent } from './shared/components/perfil/perfil';
import { SinModulosComponent } from './shared/components/sin-modulos/sin-modulos';
import { authGuard } from './core/guards/auth.guard';
import { superAdminGuard } from './core/guards/super-admin.guard';
import { moduloGuard, moduloChildGuard } from './core/guards/modulo.guard';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'recuperar-contrasena', component: RecuperarContrasenaComponent },
  { path: 'restablecer-contrasena', component: RestablecerContrasenaComponent },

  // Rutas exclusivas de Super Administrador
  {
    path: 'super-usuario',
    canActivate: [authGuard, superAdminGuard],
    canActivateChild: [authGuard, superAdminGuard],
    children: [
      { path: 'dashboard', component: DashboardComponent },
      { path: 'empresas', component: EmpresasComponent },
      { path: 'empresas/:empresaId/suscripciones', component: SuscripcionesComponent },
      { path: 'perfil', component: PerfilComponent },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },

  // Rutas del Área de Empresa / Tenant (acceso por módulos dinámicos)
  {
    path: 'panel',
    component: PanelLayoutComponent,
    canActivate: [authGuard],
    canActivateChild: [authGuard, moduloChildGuard],
    children: [
      {
        path: 'agenda',
        component: AgendaComponent,
        data: { modulo: 'citas' },
      },
      {
        path: 'pacientes',
        component: PacientesComponent,
        data: { modulo: 'clientes_pacientes' },
      },
      {
        path: 'pacientes/:id',
        component: PacienteDetalleComponent,
        data: { modulo: 'clientes_pacientes' },
      },
      {
        path: 'perfil',
        component: PerfilComponent,
      },
      {
        path: 'sin-modulos',
        component: SinModulosComponent,
      },
      { path: '', redirectTo: 'agenda', pathMatch: 'full' },
    ],
  },

  // Ruta directa de perfil
  {
    path: 'perfil',
    component: PerfilComponent,
    canActivate: [authGuard],
  },

  // Redirección por defecto
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' },
];