import { firstValueFrom, map, tap } from 'rxjs';
import { ActivatedRoute } from '@angular/router';
import { DataService } from '@services/data.service';
import { TranslateModule } from '@ngx-translate/core';
import { Component, inject, OnInit } from '@angular/core';
import { LoadingService } from '@services/loading.service';
import { EbtikarChartBarComponent } from '@components/ebtikar-chart-bar/ebtikar-chart-bar.component';
import { EbtikarChartAreaComponent } from '@components/ebtikar-chart-area/ebtikar-chart-area.component';
import { EbtikarChartCircleComponent } from '@components/ebtikar-chart-circle/ebtikar-chart-circle.component';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    EbtikarChartBarComponent,
    EbtikarChartAreaComponent,
    EbtikarChartCircleComponent,
  ],
  selector: 'app-sales-statistics',
  templateUrl: './sales-statistics.component.html',
})
export class SalesStatisticsComponent implements OnInit {
  salesStatistics: any;
  branchesHighestSales: any;
  branchesHighestSalesQtn: any;
  paymentTotalsData: any[];

  route = inject(ActivatedRoute);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.statistics),
        tap((res) => {
          if (res?.IsSuccess) {
            this.salesStatistics = res.Obj;
            this.branchesHighestSales = this.getChartData(
              'BranchesTotaltSales',
              'Total',
              'BranchName'
            );
            this.branchesHighestSalesQtn = this.getChartData(
              'BranchesTotaltSalesQNT',
              'Total',
              'BranchName'
            );
            this.paymentTotalsData = [
              this.salesStatistics.TotalCashSaleInvoice,
              this.salesStatistics.TotalDebitSaleInvoice,
              this.salesStatistics.TotalVisaSaleInvoice,
            ];
          }
        })
      )
    );
  }

  getChartData(dataListName: string, dataKey: string, categoryKey: string) {
    const list = this.salesStatistics[dataListName];
    return list?.length > 0
      ? {
          data: list.map((item: any) => item[dataKey]),
          categories: list.map((item: any) => item[categoryKey]),
        }
      : { data: [], categories: [] };
  }
}
