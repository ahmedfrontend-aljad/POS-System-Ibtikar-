import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { RouterModule } from '@angular/router';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { branchesApi, realEstatReports } from '@constants/api.constant';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import * as FileSaver from 'file-saver';
import { NgxSpinnerService } from 'ngx-spinner';
import { Subscription, firstValueFrom, tap } from 'rxjs';
import * as XLSX from 'xlsx';

@Component({
  selector: 'app-rented-unrented-units-by-contracts',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    RouterModule,
    TranslateModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
  ],
  templateUrl: './rented-unrented-units-by-contracts.component.html',
  providers: [DatePipe],
})
export class RentedUnrentedUnitsByContractsComponent implements OnInit {
  filters: any = {};
  branches: any[] = [];
  reportData: any = null;
  showClearFilters = false;
  filterForm: FormGroup;
  subs: Subscription[] = [];
  fb = inject(FormBuilder);
  datePipe = inject(DatePipe);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  spinner = inject(NgxSpinnerService);

  async ngOnInit() {
    this.getBranches();
    this.initForm();
  }

  initForm() {
    this.filterForm = this.fb.group({
      branchId: [null],
      fromDate: [null],
      toDate: [null],
    });
  }

  getBranches() {
    firstValueFrom(
      this.dataService.get(`${branchesApi}/GetAllForDropDown`).pipe(
        tap({
          next: (res) => {
            this.branches = res;
          },
          error: (err) => {
            console.error(' خطأ أثناء تحميل الفروع:', err);
          },
        })
      )
    );
  }

  applyFilter() {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.helpers.cleanNullValues(this.filters);

    console.log('📤 Filters sent to API:', this.filters);
    console.log('📅 From Date:', this.filterForm.value.fromDate);
    console.log('📅 To Date:', this.filterForm.value.toDate);
    this.getReportData();
  }

  getReportData(): void {
    this.loadingService.start();

    firstValueFrom(
      this.dataService
        .post(`${realEstatReports}/RentedUnrentedReport`, this.filters)
        .pipe(
          tap({
            next: (res) => {
              this.loadingService.stop();
              console.log('✅ Response:', res);
              this.reportData = res.Obj;
            },
            error: (err) => {
              this.loadingService.stop();
              console.error('❌ API Error:', err);
            },
          })
        )
    );
  }

  clearFilters() {
    this.filterForm.reset();
    this.reportData = null;
    this.showClearFilters = false;
    this.filters = {};
  }

  exportToExcel() {
    if (!this.reportData) return;

    const wsData = [
      ['Total Rooms', this.reportData.TotalRooms],
      ['Rented Rooms', this.reportData.RentedRooms],
      ['Unrented Rooms', this.reportData.UnrentedRooms],
      ['Rented %', this.reportData.RentedPercentage + '%'],
    ];

    const worksheet = XLSX.utils.aoa_to_sheet(wsData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Summary');

    const excelBuffer: any = XLSX.write(workbook, {
      bookType: 'xlsx',
      type: 'array',
    });
    const exportedFile: Blob = new Blob([excelBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(exportedFile, 'Rented_Unrented_Units.xlsx');
  }

  openPrintPreview(): void {
    if (!this.reportData) return;

    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    };

    const formattedDate = new Date().toLocaleDateString('en-US', options);

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const rentedRows = (this.reportData?.RentedList || [])
      .map(
        (unit: any, i: number) => `
      <tr>
        <td>${i + 1}</td>
        <td>${unit?.Id ?? '-'}</td>
        <td>${unit?.NameAr ?? '-'}</td>
        <td><span class="badge bg-success">${this.translate.instant(
          'RentedUnrentedContracts.Rented'
        )}</span></td>
      </tr>`
      )
      .join('');

    const unrentedRows = (this.reportData?.UnrentedList || [])
      .map(
        (unit: any, i: number) => `
      <tr>
        <td>${(this.reportData?.RentedList?.length || 0) + i + 1}</td>
        <td>${unit?.Id ?? '-'}</td>
        <td>${unit?.NameAr ?? '-'}</td>
        <td><span class="badge bg-danger">${this.translate.instant(
          'RentedUnrentedContracts.Unrented'
        )}</span></td>
      </tr>`
      )
      .join('');

    const htmlContent = `
  <html>
  <head>
    <title>${this.translate.instant(
      'RentedUnrentedContracts.RentedUnrentedUnitsbyContracts'
    )}</title>
    <style>
      body {
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        margin: 0;
        padding: 20px;
        background-color: #f9fafb;
        color: #333;
      }
      .container {
        background: #ffffff;
        padding: 30px;
        border-radius: 12px;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        max-width: 900px;
        margin: 0 auto;
      }
      h2 {
        color: #1a73e8;
        font-size: 24px;
        font-weight: 600;
        margin-bottom: 20px;
        text-align: center;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 20px;
        background-color: #fff;
        border-radius: 8px;
        overflow: hidden;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
      }
      th, td {
        padding: 12px;
        text-align: center;
        border: 1px solid #e0e0e0;
      }
      th {
        background-color: #1a73e8;
        color: #fff;
        font-weight: 600;
        text-transform: uppercase;
        font-size: 14px;
      }
      tr:nth-child(even) {
        background-color: #f8f9fa;
      }
      tr:hover {
        background-color: #f1f3f4;
      }
      .badge {
        padding: 6px 10px;
        border-radius: 6px;
        color: #fff;
        font-size: 12px;
      }
      .bg-success { background-color: #28a745; }
      .bg-danger { background-color: #dc3545; }
      .footer {
        margin-top: 30px;
        font-size: 12px;
        color: #666;
        text-align: center;
        border-top: 1px solid #e0e0e0;
        padding-top: 15px;
      }
      @media print {
        body { background-color: #fff; padding: 0; }
        .container { box-shadow: none; border-radius: 0; padding: 10px; }
        table { box-shadow: none; }
        .footer { border-top: none; }
      }
    </style>
  </head>
  <body>
    <div class="container">
      <h2>${this.translate.instant(
        'RentedUnrentedContracts.RentedUnrentedUnitsbyContracts'
      )}</h2>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>${this.translate.instant(
              'RentedUnrentedContracts.UnitCode'
            )}</th>
            <th>${this.translate.instant(
              'RentedUnrentedContracts.UnitName'
            )}</th>
            <th>${this.translate.instant('status')}</th>
          </tr>
        </thead>
        <tbody>
          ${rentedRows || ''}
          ${unrentedRows || ''}
          ${
            !this.reportData?.RentedList?.length &&
            !this.reportData?.UnrentedList?.length
              ? `<tr><td colspan="4" class="text-muted">${this.translate.instant(
                  'RentedUnrentedContracts.NoData'
                )}</td></tr>`
              : ''
          }
        </tbody>
      </table>
      <div class="footer">
        Printed on: ${formattedDate}
      </div>
    </div>
    <script>
      window.onload = function() {
        window.print();
      }
    </script>
  </body>
  </html>
  `;

    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  }
}
