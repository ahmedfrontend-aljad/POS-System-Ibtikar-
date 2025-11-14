import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { NgxSpinnerService } from 'ngx-spinner';
import { apiUrl } from '@constants/api.constant';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { TableService } from '@services/table.service';
import { ToastService } from '@services/toast-service';
import { MultiSelectModule } from 'primeng/multiselect';
import { IPagination } from '@models/IPagination.model';
import { firstValueFrom, Subscription, tap } from 'rxjs';
import { Component, inject, OnInit } from '@angular/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { HelpersService } from '@services/helpers.service';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { PAGE_SIZE, ZATCA_Token } from '@constants/general.constant';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    ButtonModule,
    CommonModule,
    TranslateModule,
    InlineSVGModule,
    FormatValuePipe,
    MultiSelectModule,
    NgbPaginationModule,
  ],
  selector: 'app-unsent-return-invoices',
  templateUrl: './unsent-return-invoices.component.html',
})
export class UnsentReturnInvoicesComponent implements OnInit {
  pageNo = 1;
  changedColumns: any;
  pageSize = PAGE_SIZE;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  unsentReturnedInvoices: any[];
  tableStorage = 'unsent-return-invoices-list-table';
  defaultStorage = 'unsent-return-invoices-list-default-selected';
  defaultSelected: any[] = [
    { field: 'BranchName', header: 'BranchName' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'ClientName', header: 'ClientName' },
    { field: 'TotalDisc', header: 'TotalDisc' },
    { field: 'TotalInvoice', header: 'TotalInvoice' },
    { field: 'TotalInvoiceVatAmount', header: 'TotalInvoiceVatAmount' },
    { field: 'TotalInvoiceAfterVat', header: 'TotalInvoiceAfterVat' },
  ];

  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  spinner = inject(NgxSpinnerService);
  toast = inject(ToastService);

  async ngOnInit() {
    this.getUnSentReturnedInvoices();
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
    this.allColumns = this.tableService.tableColumns(
      this.unsentReturnedInvoices?.length
        ? this.unsentReturnedInvoices[0]
        : this.defaultSelected.map((col) => col.field),
      this.defaultSelected
    );

    [this.changedColumns, this._selectedColumns] =
      await this.tableService.storageFn(
        this.defaultSelected,
        this.defaultStorage,
        this._selectedColumns
      );
  }

  changeInHideShow(ev: any): void {
    this._selectedColumns = ev.value;
    this.helpers.setItemToLocalStorage(
      this.defaultStorage,
      this._selectedColumns
    );
    if (this.helpers.checkItemFromLocalStorage(this.tableStorage)) {
      let ts = this.helpers.getItemFromLocalStorage(this.tableStorage);
      let tsIndex: any = ts?.columnOrder.findIndex(
        (el: any) => el === ev.itemValue.field
      );
      if (tsIndex >= 0) {
        ts.columnOrder.splice(tsIndex, 1);
      } else {
        ts.columnOrder.push(ev.itemValue.field);
      }
      this.helpers.setItemToLocalStorage(this.tableStorage, ts);
    }
  }

  columnsReorder(ev: any): void {
    this._selectedColumns = ev.columns;
    this.helpers.setItemToLocalStorage(this.defaultStorage, ev.columns);
  }

  getUnSentReturnedInvoices(): void {
    let params = {
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_ZatcaServices/GetReturnSaleInvoicesUnSentPaged`,
          null,
          { params }
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              this.setData(res.Obj);
            }
          })
        )
    );
  }

  setData(res: any): void {
    this.unsentReturnedInvoices = res.PagedResult;
    this.pagination = {
      TotalCount: res.TotalCount,
    };
  }

  page(ev: any): void {
    this.pageNo = ev;
    this.getUnSentReturnedInvoices();
  }

  sendReturnedInvoice(id: any): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_ZatcaServices/SendInvReturnToZatca?id=${id}`,
          {
            token: this.helpers.getItemFromLocalStorage(ZATCA_Token),
          }
        )
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              this.toast.show(res.Message, {
                classname: Toast.success,
              });
              this.getUnSentReturnedInvoices();
              this.spinner.hide();
            }
          })
        )
    );
  }

  sendAllInvoices(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_ZatcaServices/SendAllSalesReturnInvToZatca`,
          null
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              this.toast.show(Toast.send, {
                classname: Toast.success,
              });
              this.getUnSentReturnedInvoices();
            }
          })
        )
    );
  }
}
