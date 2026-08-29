import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { DashboardService } from '../../core/services/dashboard.service';
import { EmpresaService } from '../../core/services/empresa.service';
import { UserMenuComponent } from '../../shared/components/user-menu/user-menu';

interface KpiCard {
  icono: 'agregar' | 'admin' | 'suscripcion' | 'empresas';
  valor: number;
  etiqueta: string;
  colorFondo: string;
  colorIcono: string;
}

interface StatCard {
  titulo: string;
  valor: string;
  conSparkline?: boolean;
}

interface EstadisticaLegendItem {
  nombre: string;
  valor: number;
  color: string;
}

interface ReporteLabel {
  hora: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, UserMenuComponent],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  private readonly empresaService = inject(EmpresaService);

  fechaActual = signal(this.formatearFecha(new Date()));

  // ---------- Tarjetas de acciones rápidas (arriba) ----------
  kpiCards = signal<KpiCard[]>([
    { icono: 'agregar', valor: 0, etiqueta: 'Agregar veterinaria', colorFondo: '#e8f1fd', colorIcono: '#3b82f6' },
    { icono: 'admin', valor: 0, etiqueta: 'Crear Administrador', colorFondo: '#fef6e0', colorIcono: '#f2b90c' },
    { icono: 'suscripcion', valor: 0, etiqueta: 'Gestionar Suscripcion', colorFondo: '#fdeaea', colorIcono: '#e05a5a' },
    { icono: 'empresas', valor: 0, etiqueta: 'Ver empresas', colorFondo: '#e9f9ef', colorIcono: '#2fbf6e' },
  ]);

  // ---------- Tarjetas de estadísticas pequeñas ----------
  statCards = signal<StatCard[]>([
    { titulo: 'Veterinarias Registradas', valor: '0' },
    { titulo: 'Usuarios por mes', valor: '0' },
    { titulo: 'Uso plataforma', valor: '0m 0s' },
    { titulo: 'Crecimiento empresas', valor: '0%' },
    { titulo: 'Veterinarias activas', valor: '0%', conSparkline: true },
    { titulo: 'Distribucion planes', valor: '0%', conSparkline: true },
  ]);

  // ---------- Donut de estadísticas ----------
  // ⚠️ NOTA: El endpoint para estadísticas de ventas/transacciones (ej. GET /dashboard/estadisticas)
  // no existe aún en el backend. Se mantiene en 0 con estado visual vacío explícito para no simular datos falsos.
  transaccionesPorcentaje = signal(0);
  estadisticasLegend = signal<EstadisticaLegendItem[]>([
    { nombre: 'Ventas', valor: 0, color: '#3b82f6' },
    { nombre: 'Distribucion', valor: 0, color: '#f2b90c' },
    { nombre: 'Retorno', valor: 0, color: '#f0824a' },
  ]);

  // ---------- Gráfico de reportes (línea) ----------
  reporteLabels = signal<ReporteLabel[]>([
    { hora: '10am' }, { hora: '11am' }, { hora: '12am' }, { hora: '01am' },
    { hora: '02am' }, { hora: '03am' }, { hora: '04am' }, { hora: '05am' },
    { hora: '06am' }, { hora: '07am' },
  ]);
  reporteValores = signal<number[]>(new Array(10).fill(0));
  hayDatosReporte = signal(false);

  ngOnInit(): void {
    // 1. Llamada al endpoint oficial GET /dashboard/resumen (se mantiene intacto para cuando el backend lo exponga)
    this.dashboardService.resumen().subscribe({
      next: (resumen) => {
        const porcentajeActivas =
          resumen.empresas.total > 0
            ? Math.round((resumen.empresas.activas / resumen.empresas.total) * 100)
            : 0;

        const porcentajeCrecimiento =
          resumen.empresas.total > 0
            ? Math.round((resumen.empresas.nuevas_este_mes / resumen.empresas.total) * 100)
            : 0;

        this.statCards.update((cards) =>
          cards.map((card) => {
            switch (card.titulo) {
              case 'Veterinarias Registradas':
                return { ...card, valor: `${resumen.empresas.total}` };
              case 'Usuarios por mes':
                return { ...card, valor: `${resumen.usuarios.activos}` };
              case 'Crecimiento empresas':
                return { ...card, valor: `${porcentajeCrecimiento}%` };
              case 'Veterinarias activas':
                return { ...card, valor: `${porcentajeActivas}%` };
              default:
                return card;
            }
          })
        );

        this.kpiCards.update((cards) =>
          cards.map((card) => {
            if (card.icono === 'empresas' || card.icono === 'agregar') {
              return { ...card, valor: resumen.empresas.total };
            }
            if (card.icono === 'suscripcion') {
              return { ...card, valor: resumen.suscripciones?.activas || resumen.empresas.activas };
            }
            if (card.icono === 'admin') {
              return { ...card, valor: resumen.usuarios?.activos || 0 };
            }
            return card;
          })
        );
      },
      error: () => {
        // Fallback silencioso: se calculan datos reales a partir de los endpoints que SÍ existen hoy
      },
    });

    // 2. Cálculo dinámico en tiempo real con datos de EmpresaService.listar() (disponible hoy)
    this.empresaService.listar().subscribe({
      next: (res) => {
        const lista = res.data || [];
        const total = res.total ?? lista.length;
        const activas = lista.filter((e) => e.estado === 'activa').length;

        const ahora = new Date();
        const mesActual = ahora.getMonth();
        const anioActual = ahora.getFullYear();

        const creadasMes = lista.filter((e) => {
          if (!e.creado_en) return false;
          const fecha = new Date(e.creado_en);
          return fecha.getMonth() === mesActual && fecha.getFullYear() === anioActual;
        }).length;

        const porcentajeActivas = total > 0 ? Math.round((activas / total) * 100) : 0;
        const porcentajeCrecimiento = total > 0 ? Math.round((creadasMes / total) * 100) : 0;

        this.statCards.update((cards) =>
          cards.map((card) => {
            switch (card.titulo) {
              case 'Veterinarias Registradas':
                return { ...card, valor: `${total}` };
              case 'Crecimiento empresas':
                return { ...card, valor: `${porcentajeCrecimiento}%` };
              case 'Veterinarias activas':
                return { ...card, valor: `${porcentajeActivas}%` };
              default:
                return card;
            }
          })
        );

        this.kpiCards.update((cards) =>
          cards.map((card) => {
            switch (card.icono) {
              case 'agregar':
              case 'empresas':
                return { ...card, valor: total };
              case 'suscripcion':
                return { ...card, valor: activas };
              default:
                return card;
            }
          })
        );
      },
      error: () => {
        // Manejo silencioso si el backend estuviera desconectado
      },
    });
  }

  private formatearFecha(fecha: Date): string {
    const dia = String(fecha.getDate()).padStart(2, '0');
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const anio = fecha.getFullYear();
    return `${dia}-${mes}-${anio}`;
  }

  /** Convierte el arreglo de valores en puntos "x,y" para el <polyline> del SVG. */
  puntosLinea(ancho: number, alto: number): string {
    const valores = this.reporteValores();
    const max = 100; // escala fija 0-100 como en el mockup
    const paso = ancho / (valores.length - 1);

    return valores
      .map((valor, i) => {
        const x = i * paso;
        const y = alto - (valor / max) * alto;
        return `${x},${y}`;
      })
      .join(' ');
  }
}
