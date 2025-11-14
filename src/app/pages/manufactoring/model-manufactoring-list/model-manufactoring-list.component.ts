import { Toast } from '@enums/toast.enum';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DataService } from '@services/data.service';
import { apiUrl, manufactoringApi } from '@constants/api.constant';
import { ToastService } from '@services/toast-service';
import { MultiSelectModule } from 'primeng/multiselect';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { HelpersService } from '@services/helpers.service';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { NgbModal, NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { CustomTableService } from '@services/custom-table.service';
import { LoadingService } from '@services/loading.service';
import { TableModule } from 'primeng/table';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';

@Component({
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    ButtonModule,
    RouterModule,
    TranslateModule,
    FormatValuePipe,
    MultiSelectModule,
  ],
  selector: 'app-model-manufactoring-list',
  templateUrl: './model-manufactoring-list.component.html',
})
export class ModelManufactoringListComponent implements OnInit, OnDestroy {
  manufactoringList: any[];
  changedColumns: any;
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'manufactoring-list-table';
  defaultStorage = 'manufactoring-list-default-selected';
  defaultSelected: any[] = [
    { field: 'ModelName', header: 'ModelName' },
    { field: 'CreatedDate', header: 'CreatedDate' },
    { field: 'Date', header: 'date' },
  ];

  modal = inject(NgbModal);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(CustomTableService);
  loadingService = inject(LoadingService);
  translate = inject(TranslateService);
  offcanvasService = inject(NgbOffcanvas);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.manufactoringList),
        tap((res) => {
          if (res.IsSuccess) {
            this.manufactoringList = res.Obj;
          }
        })
      )
    );
    await this.InitTable();
  }

  async InitTable() {
    await this.initTableColumns();
    this.subs.push(
      this.translate.onLangChange.subscribe(async () => {
        await this.initTableColumns();
      })
    );
  }

  async initTableColumns() {
    [this.allColumns, this.changedColumns, this._selectedColumns] =
      await this.tableService.initTableColumns(
        this.manufactoringList[0] || this.defaultSelected.map((obj) => obj.field),
        this.defaultSelected,
        this.defaultStorage,
        this._selectedColumns
      );
  }

  changeInHideShow(ev: any): void {
    this._selectedColumns = this.tableService.hideShowColumns(
      ev,
      this._selectedColumns,
      this.defaultStorage,
      this.tableStorage
    );
  }

  columnsReorder(ev: any): void {
    this._selectedColumns = ev.columns;
    this.helpers.setItemToLocalStorage(this.defaultStorage, ev.columns);
  }

  getmanufactoringList(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${manufactoringApi}/GetModelManufactoringService`).pipe(
        tap(async (res) => {
          if (res.IsSuccess) {
            this.manufactoringList = res.Obj;
            await this.InitTable();
            this.loadingService.stop();
          }
        })
      )
    );
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteModel',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.loadingService.start();
        firstValueFrom(
          this.dataService
            .delete(`${manufactoringApi}/DeleteModelManufactoringService?id=${item.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.loadingService.stop();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getmanufactoringList();
                }
              })
            )
        );
      }
    });
  }

  printReport(item: any): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPos_ProductManufacturing/GetModelManufactoringByIdService?id=${item.Id}`).pipe(
        tap((res) => {
          if (res.IsSuccess) {
            const data = res.Obj[0];
            const printContents = this.generatePrintContent(data);
            const popupWin = window.open('', '_blank', 'top=0,left=0,height=100%,width=auto');
            popupWin?.document.open();
            popupWin?.document.write(`
              <html>
                <head>
                  <title>Print Report</title>
                  <style>
                    ${this.getPrintStyles()}
                  </style>
                </head>
                <body onload="window.print();window.close()">
                  ${printContents}
                </body>
              </html>
            `);
            popupWin?.document.close();
          } else {
            this.toast.show('Failed to load data', { classname: Toast.error });
          }
        })
      )
    ).then(() => {
      this.loadingService.stop();
    }).catch(() => {
      this.toast.show('Error fetching data', { classname: Toast.error });
      this.loadingService.stop();
    });
  }

  exportRowToExcel(item: any): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPos_ProductManufacturing/GetModelManufactoringByIdService?id=${item.Id}`).pipe(
        tap((res) => {
          if (res.IsSuccess) {
            const data = res.Obj[0];
            this.exportDataToExcel(data);
          } else {
            this.toast.show('Failed to load data', { classname: Toast.error });
          }
        })
      )
    ).then(() => {
      this.loadingService.stop();
    }).catch(() => {
      this.toast.show('Error fetching data', { classname: Toast.error });
      this.loadingService.stop();
    });
  }

  exportDataToExcel(data: any): void {
    // تحضير بيانات الهيدر
    const headerData = {
      ModelName: data.ModelName,
      CreatedDate: data.CreatedDate,
      Date: new Date(data.Date).toLocaleDateString('en-GB'),
    };

    // تحضير بيانات الـ Outgoings
    const outgoingsData = (data.ModelManufacturingOutgoings || []).map((out: any) => ({
      ItemName: out.ItemsOutgoingName || '',
      Unit: out.UnitOutgoingName || '',
      Quantity: out.QtyOutgoing || 0,
      Cost: out.CostOutgoing || 0,
      TotalCost: out.TotalCostOutgoing || 0,
    }));

    // تحضير بيانات الـ Incomings
    const incomingsData = (data.ModelManufacturingInComings || []).map((inc: any) => ({
      ItemName: inc.ItemsInComingName || '',
      Unit: inc.UnitInComingName || '',
      Quantity: inc.QtyInComing || 0,
      Cost: inc.CostInComing || 0,
      TotalCost: inc.TotalCostInComing || 0,
    }));

    // ترجمة المفاتيح
    const translatedHeader = this.helpers.translateObjectKeys(headerData);
    const translatedOutgoings = outgoingsData.map((out: any) => this.helpers.translateObjectKeys(out));
    const translatedIncomings = incomingsData.map((inc: any) => this.helpers.translateObjectKeys(inc));

    // تجميع البيانات في شكل واحد للتصدير
    const excelData = [
      { ...translatedHeader },
      { '': '' }, // سطر فاصل
      { OutgoingMaterials: this.translate.instant('outgoingMaterials') },
      ...translatedOutgoings,
      { '': '' }, // سطر فاصل
      { IncomingProducts: this.translate.instant('incomingProducts') },
      ...translatedIncomings,
    ];

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
    const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const exportedFile: Blob = new Blob([excelBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(exportedFile, `${data.ModelName}_Manufacturing_Report.xlsx`);
  }

  generatePrintContent(data: any): string {
    const formatDate = (date: any) => {
      if (!date) return '';
      const d = new Date(date);
      return d.toLocaleDateString('en-GB'); // تنسيق DD/MM/YYYY
    };

    const today = new Date().toLocaleDateString('en-GB');

    return `
      <div class="print-container">
        <header class="print-header">
          <h1>${this.translate.instant('manufacturingReport')}</h1>
          <p>${this.translate.instant('date')}: ${formatDate(data?.Date ?? '')}</p>
        </header>

        <section class="print-details">
          <h2>${this.translate.instant('modelDetails')}</h2>
          <table class="details-table">
            <tr><th>${this.translate.instant('modelName')}</th><td>${data?.ModelName ?? ''}</td></tr>
          </table>
        </section>

        <section class="print-table">
          <h2>${this.translate.instant('outgoingMaterials')}</h2>
          <table class="data-table">
            <thead>
              <tr><th>${this.translate.instant('itemName')}</th><th>${this.translate.instant('unit')}</th><th>${this.translate.instant('quantity')}</th><th>${this.translate.instant('cost')}</th><th>${this.translate.instant('totalCost')}</th></tr>
            </thead>
            <tbody>
              ${(data?.ModelManufacturingOutgoings ?? []).map((out: any) => `
                <tr>
                  <td>${out.ItemsOutgoingName || ''}</td>
                  <td>${out.UnitOutgoingName || ''}</td>
                  <td>${out.QtyOutgoing || 0}</td>
                  <td>${out.CostOutgoing || 0}</td>
                  <td>${out.TotalCostOutgoing || 0}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </section>

        <section class="print-table">
          <h2>${this.translate.instant('incomingProducts')}</h2>
          <table class="data-table">
            <thead>
              <tr><th>${this.translate.instant('itemName')}</th><th>${this.translate.instant('unit')}</th><th>${this.translate.instant('quantity')}</th><th>${this.translate.instant('cost')}</th><th>${this.translate.instant('totalCost')}</th></tr>
            </thead>
            <tbody>
              ${(data?.ModelManufacturingInComings ?? []).map((inc: any) => `
                <tr>
                  <td>${inc.ItemsInComingName || ''}</td>
                  <td>${inc.UnitInComingName || ''}</td>
                  <td>${inc.QtyInComing || 0}</td>
                  <td>${inc.CostInComing || 0}</td>
                  <td>${inc.TotalCostInComing || 0}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </section>

        <footer class="print-footer">
          <p>${today}</p>
        </footer>
      </div>
    `;
  }

  getPrintStyles(): string {
    return `
      body {
        font-family: Arial, sans-serif;
        direction: rtl; /* الافتراضي للغة العربية */
      }
      .rtl body {
        direction: rtl;
        text-align: right;
      }
      .print-container {
        max-width: 800px;
        margin: auto;
      }
      .print-header {
        text-align: center;
        border-bottom: 2px solid #007bff;
        padding-bottom: 10px;
      }
      .print-details, .print-table {
        margin: 20px 0;
      }
      table {
        width: 100%;
        border-collapse: collapse;
      }
      th {
        background-color: #007bff;
        color: white;
        padding: 8px;
        text-align: right;
      }
      td {
        padding: 8px;
        border: 1px solid #ddd;
      }
      tr:nth-child(even) {
        background-color: #f9f9f9;
      }
      .print-footer {
        text-align: center;
        font-size: 12px;
        color: #666;
        border-top: 1px solid #ddd;
        padding-top: 10px;
      }
    `;
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe);
  }
}