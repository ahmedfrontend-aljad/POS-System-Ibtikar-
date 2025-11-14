import {
  ApexChart,
  ApexLegend,
  ApexStroke,
  ApexTooltip,
  ApexPlotOptions,
  NgApexchartsModule,
  ApexAxisChartSeries,
} from 'ng-apexcharts';
import { firstValueFrom } from 'rxjs';
import { TranslateService } from '@ngx-translate/core';
import { Component, inject, Input, OnInit } from '@angular/core';
import { getCSSVariableValue } from 'src/app/_metronic/kt/_utils';

@Component({
  standalone: true,
  imports: [NgApexchartsModule],
  selector: 'app-ebtikar-chart-circle',
  templateUrl: './ebtikar-chart-circle.component.html',
})
export class EbtikarChartCircleComponent implements OnInit {
  @Input({ required: true }) series: any;
  @Input({ required: true }) seriesName: any;
  @Input({ required: true }) labels: any;

  chart: ApexChart;
  tooltip: ApexTooltip;
  legend: ApexLegend;
  stroke: ApexStroke;
  responsive: any;
  dataLabels: any;
  seriesData: ApexAxisChartSeries = [];
  plotOptions: ApexPlotOptions;

  infoColor = getCSSVariableValue('--bs-info');
  baseColor = getCSSVariableValue('--bs-primary');
  dangerColor = getCSSVariableValue('--bs-danger');
  warningColor = getCSSVariableValue('--bs-warning');
  lightColor = getCSSVariableValue('--bs-primary-light');
  infoLightColor = getCSSVariableValue('--bs-info-light');
  dangerLightColor = getCSSVariableValue('--bs-danger-light');

  translate = inject(TranslateService);

  ngOnInit(): void {
    this.chartOptions();
    this.chartSeriesData();
    this.translate.onLangChange.subscribe((_) => {
      this.chartSeriesData();
    });
  }

  async chartSeriesData() {
    let labels: any = [];
    await this.labels.forEach(async (el: any) => {
      labels.push(await firstValueFrom(this.translate.get(`${el}`)));
    });
    this.labels = labels;
  }

  async chartOptions() {
    this.chart = {
      height: 350,
      type: 'pie',
    };
    this.legend = {
      position: 'right',
      offsetX: 20,
      itemMargin: {
        vertical: 10,
      },
      formatter: (seriesName: string, opts: any) => {
        const value = opts.w.globals.series[opts.seriesIndex];
        return `<b>${seriesName} = ${value}</b>`;
      },
    };
    this.stroke = {
      show: false,
    };
    this.tooltip = {
      enabled: true,
    };
    this.responsive = [
      {
        breakpoint: 480,
        options: {
          chart: {
            width: 200,
          },
          legend: {
            position: 'bottom',
          },
        },
      },
    ];
  }
}
