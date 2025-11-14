import {
  ApexFill,
  ApexYAxis,
  ApexChart,
  ApexXAxis,
  ApexLegend,
  ApexStroke,
  ApexStates,
  ApexTooltip,
  ApexMarkers,
  ApexDataLabels,
  ApexPlotOptions,
  NgApexchartsModule,
  ApexAxisChartSeries,
} from 'ng-apexcharts';
import { firstValueFrom, Subscription } from 'rxjs';
import { TranslateService } from '@ngx-translate/core';
import { Component, inject, Input, OnInit } from '@angular/core';
import { getCSSVariableValue } from 'src/app/_metronic/kt/_utils';

@Component({
  standalone: true,
  imports: [NgApexchartsModule],
  selector: 'app-ebtikar-chart-bar',
  templateUrl: './ebtikar-chart-bar.component.html',
})
export class EbtikarChartBarComponent implements OnInit {
  @Input({ required: true }) series: any;
  @Input({ required: true }) seriesName: any;
  @Input({ required: true }) categories: any;
  fill: ApexFill;
  chart: ApexChart;
  yAxis: ApexYAxis;
  xAxis: ApexXAxis;
  legend: ApexLegend;
  stroke: ApexStroke;
  states: ApexStates;
  tooltip: ApexTooltip;
  markers: ApexMarkers;
  subs: Subscription[] = [];
  dataLabels: ApexDataLabels;
  plotOptionsBar: ApexPlotOptions;
  seriesData: ApexAxisChartSeries = [];
  baseColor = getCSSVariableValue('--bs-primary');
  labelColor = getCSSVariableValue('--bs-gray-500');
  borderColor = getCSSVariableValue('--bs-gray-200');
  lightColor = getCSSVariableValue('--bs-primary-light');

  translate = inject(TranslateService);

  ngOnInit(): void {
    this.chartOptions();
    this.chartSeriesData();
    this.translate.onLangChange.subscribe((_) => {
      this.chartSeriesData();
    });
  }

  async chartSeriesData() {
    let categories: any = [];
    this.seriesData = [
      {
        name: await firstValueFrom(this.translate.get(`${this.seriesName}`)),
        data: this.series,
      },
    ];
    await this.categories.forEach(async (el: any) => {
      categories.push(await firstValueFrom(this.translate.get(`${el}`)));
    });
    this.xAxis = {
      categories: categories,
    };
  }

  async chartOptions() {
    this.chart = {
      fontFamily: 'inherit',
      type: 'bar',
      height: 350,
      toolbar: {
        show: false,
      },
    };
    this.plotOptionsBar = {
      bar: {
        borderRadius: 3,
        columnWidth: '5%',
      },
    };
    this.legend = {
      show: false,
    };
    this.dataLabels = {
      enabled: false,
    };
    this.fill = {
      type: 'solid',
      opacity: 1,
    };
    this.stroke = {
      curve: 'smooth',
      show: true,
      width: 3,
      colors: [this.baseColor],
    };
    this.markers = {
      strokeColors: this.baseColor,
      strokeWidth: 3,
    };
    this.states = {
      hover: <any>{
        filter: {
          type: 'none',
          value: 0,
        },
      },
      active: <any>{
        allowMultipleDataPointsSelection: false,
        filter: {
          type: 'none',
          value: 0,
        },
      },
    };
    this.yAxis = {
      labels: {
        style: {
          colors: this.labelColor,
          fontSize: '12px',
        },
      },
    };
    this.xAxis = {
      axisBorder: {
        show: false,
      },
      axisTicks: {
        show: false,
      },
      labels: {
        style: {
          colors: this.labelColor,
          fontSize: '12px',
        },
      },
      crosshairs: {
        position: 'front',
        stroke: {
          color: this.baseColor,
          width: 1,
          dashArray: 3,
        },
      },
    };
    this.tooltip = {
      style: {
        fontSize: '12px',
      },
    };
  }
}
