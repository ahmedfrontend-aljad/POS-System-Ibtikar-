import { CommonModule, DatePipe, DecimalPipe, NgStyle } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { realEstatReports } from '@constants/api.constant';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { ChartModule } from 'primeng/chart';
import { TableModule } from 'primeng/table';
import { firstValueFrom, map, tap } from 'rxjs';
import { CardModule } from 'primeng/card';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    TableModule,
    TranslateModule,
    DecimalPipe,
    DatePipe,
    NgStyle,
    ChartModule,
    CardModule,
  ],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent implements OnInit {
  private _ActivatedRoute = inject(ActivatedRoute);
  private _DataService = inject(DataService);
  summaryData: any = {};
  contractsList: any[] = [];
  paymentsList: any[] = [];
  occupancyChartData: any;
  occupancyChartOptions: any;
  revenueChartData: any;
  revenueChartOptions: any;
  buildingsChartData: any;
  buildingsChartOptions: any;
  contractsChartData: any;
  contractsChartOptions: any;
  ngOnInit() {
    this.loadDashboardData();
    this.loadAnalytics();
    this.initChartOptions();
  }

  async loadDashboardData() {
    const res = await firstValueFrom(
      this._ActivatedRoute.data.pipe(
        map((res) => res['dashboard']),
        tap((data) => {
          if (data?.IsSuccess) {
            console.log(data);

            this.contractsList = data.Obj?.ExpiringContracts || [];
            this.paymentsList = data.Obj?.ExpiringPayments || [];
          } else {
            this.contractsList = [];
            this.paymentsList = [];
          }
        })
      )
    );
  }

  getRowStyleByDate(itemDate: string) {
    if (!itemDate) return {};

    const today = new Date();
    const dueDate = new Date(itemDate);
    const diffDays = Math.ceil(
      (dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffDays < 0) {
      return { backgroundColor: '#f8d7da' };
    }

    if (diffDays <= 7) {
      return { backgroundColor: '#fff3cd' };
    }
  }

  initChartOptions() {
    this.occupancyChartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            font: { size: 12 },
            padding: 15,
            usePointStyle: true,
          },
        },
        tooltip: {
          callbacks: {
            label: (context: any) => {
              const label = context.label || '';
              const value = context.parsed || 0;
              const total = context.dataset.data.reduce(
                (a: number, b: number) => a + b,
                0
              );
              const percentage = ((value / total) * 100).toFixed(1);
              return `${label}: ${value} (${percentage}%)`;
            },
          },
        },
      },
    };

    this.revenueChartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          callbacks: {
            label: (context: any) => {
              return `${context.parsed.y.toLocaleString('ar-SA')} ر.س`;
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: (value: any) => `${value.toLocaleString('ar-SA')} ر.س`,
          },
        },
      },
    };

    this.buildingsChartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            font: { size: 12 },
            padding: 15,
            usePointStyle: true,
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
        },
      },
    };

    this.contractsChartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            font: { size: 12 },
            padding: 15,
            usePointStyle: true,
          },
        },
        tooltip: {
          callbacks: {
            label: (context: any) => {
              const label = context.label || '';
              const value = context.parsed || 0;
              return `${label}: ${value} عقد`;
            },
          },
        },
      },
    };
  }

  loadAnalytics() {
    const body = {
      branchId: null,
      fromDate: null,
      toDate: null,
    };

    this._DataService
      .post(`${realEstatReports}/CompleteAnalytics`, body)
      .subscribe({
        next: (res: any) => {
          console.log('Analytics:', res);

          if (res?.IsSuccess) {
            this.summaryData = res.Obj.Summary;
            this.prepareCharts(res.Obj);
          }
        },
        error: (err) => {
          console.error('Error loading analytics', err);
        },
      });
  }

  prepareCharts(data: any) {
    const occ = data.Charts?.occupancyStatus || [];
    this.occupancyChartData = {
      labels: occ.map((x: any) => x.Name),
      datasets: [
        {
          data: occ.map((x: any) => x.Value),
          backgroundColor: occ.map((x: any) => x.Color),
          hoverBackgroundColor: occ.map((x: any) => x.Color),
          borderWidth: 2,
          borderColor: '#fff',
        },
      ],
    };

    const rev = data.Charts?.RevenueDistribution || [];
    this.revenueChartData = {
      labels: rev.map((x: any) => x.Name),
      datasets: [
        {
          label: 'الإيرادات',
          data: rev.map((x: any) => x.Value),
          backgroundColor: rev.map((x: any) => x.Color),
          borderColor: rev.map((x: any) => x.Color),
          borderWidth: 1,
        },
      ],
    };

    const summary = data.Summary;
    this.buildingsChartData = {
      labels: [
        'المباني',
        'الطوابق',
        'الغرف الكلية',
        'الغرف المتاحة',
        'الغرف المشغولة',
      ],
      datasets: [
        {
          label: 'الإحصائيات',
          data: [
            summary.totalBuildings,
            summary.totalFloors,
            summary.totalRooms,
            summary.availableRooms,
            summary.occupiedRooms,
          ],
          backgroundColor: [
            '#FF6384',
            '#36A2EB',
            '#FFCE56',
            '#4BC0C0',
            '#9966FF',
          ],
          borderWidth: 1,
        },
      ],
    };

    this.contractsChartData = {
      labels: ['عقود نشطة', 'عقود منتهية'],
      datasets: [
        {
          data: [summary.activeContracts, summary.expiredContracts],
          backgroundColor: ['#4CAF50', '#F44336'],
          hoverBackgroundColor: ['#66BB6A', '#EF5350'],
          borderWidth: 2,
          borderColor: '#fff',
        },
      ],
    };
  }

  formatPercentage(value: number): string {
    return value != null ? `${value.toFixed(1)}%` : '-';
  }

  formatCurrency(value: number): string {
    return value != null ? `${value.toLocaleString()} ج.م` : '-';
  }
}
