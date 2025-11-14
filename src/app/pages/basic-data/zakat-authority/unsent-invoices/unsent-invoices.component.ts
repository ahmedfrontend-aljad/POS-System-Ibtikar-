import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { apiUrl } from '@constants/api.constant';
import { PAGE_SIZE, ZATCA_Token } from '@constants/general.constant';
import { Toast } from '@enums/toast.enum';
import { IPagination } from '@models/IPagination.model';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { TableService } from '@services/table.service';
import { ToastService } from '@services/toast-service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgxSpinnerService } from 'ngx-spinner';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { firstValueFrom, Subscription, tap } from 'rxjs';

@Component({
  selector: 'app-unsent-invoices',
  standalone: true,
  imports: [
    CommonModule,
    TranslateModule,
    TableModule,
    MultiSelectModule,
    ButtonModule,
    InlineSVGModule,
    FormsModule,
    FormatValuePipe,
    NgbPaginationModule,
  ],
  templateUrl: './unsent-invoices.component.html',
})
export class UnsentInvoicesComponent implements OnInit {
  unsentInvoices: any[];
  changedColumns: any;
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  pageNo = 1;
  pageSize = PAGE_SIZE;
  pagination: IPagination;
  tableStorage = 'unsent-invoices-list-table';
  defaultStorage = 'unsent-invoices-list-default-selected';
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
    this.getUnsentInvoices();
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
      this.unsentInvoices?.length
        ? this.unsentInvoices[0]
        : ['CreatedDate', 'DocNo', 'Name', 'Debit', 'Credit', 'Notes'],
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

  getUnsentInvoices(): void {
    let params = {
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_ZatcaServices/GetInvoicesUnSentPaged`,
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
    this.unsentInvoices = res.PagedResult;
    this.pagination = {
      TotalCount: res.TotalCount,
    };
  }

  page(ev: any): void {
    this.pageNo = ev;
    this.getUnsentInvoices();
  }

  sendInvoice(id: any): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPos_ZatcaServices/SendInvToZatca?id=${id}`, {
          token: this.helpers.getItemFromLocalStorage(ZATCA_Token),
        })
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              this.toast.show(res.Message, {
                classname: Toast.success,
              });
              this.getUnsentInvoices();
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
        .post(`${apiUrl}/XtraAndPos_ZatcaServices/SendAllSalesInvToZatca`, null)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              this.toast.show(Toast.send, {
                classname: Toast.success,
              });
              this.getUnsentInvoices();
            }
          })
        )
    );
  }
}
