import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { apiUrl, treasuryManagementApi } from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { Toast } from '@enums/toast.enum';
import { IPagination } from '@models/IPagination.model';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { TableService } from '@services/table.service';
import { ToastService } from '@services/toast-service';
import { NgxSpinnerService } from 'ngx-spinner';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { Subscription, firstValueFrom, tap } from 'rxjs';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { FormatValuePipe } from '@pipes/format-value.pipe';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    TableModule,
    ButtonModule,
    MultiSelectModule,
    FormsModule,
    FormatValuePipe,
    RouterModule,
    CommonModule,
    NgbPaginationModule,
  ],
  selector: 'app-approved-applications',
  templateUrl: './approved-applications.component.html',
})
export class ApprovedApplicationsComponent implements OnInit {
  changedColumns: any;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  approvedTransfers: any[];
  _selectedColumns: any[] = [];
  tableStorage = 'transfers-under-procedure-table';
  defaultStorage = 'transfers-under-procedure-default-selected';
  printPdfApi = `${apiUrl}/XtraAndPosMobileReport/StorageTransferPending`;
  defaultSelected: any[] = [
    { field: 'DocNo', header: 'DocNo' },
    { field: 'BranchName', header: 'BranchName' },
    { field: 'CreatedDate', header: 'CreatedDate' },
    { field: 'TotalInvoice', header: 'TotalInvoice' },
    { field: 'TotalDisc', header: 'TotalDisc' },
    { field: 'TotalInvoiceAfterVat', header: 'TotalInvoiceAfterVat' },
  ];

  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  spinner = inject(NgxSpinnerService);
  translate = inject(TranslateService);
  toast = inject(ToastService);
  modal = inject(NgbModal);

  async ngOnInit() {
    this.getApplicationsUnderProcedure();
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
      this.approvedTransfers?.length ? this.approvedTransfers[0] : [],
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

  getApplicationsUnderProcedure(): void {
    this.spinner.show();
    let params = {
      pageNumber: this.pagination?.PageNumber || 1,
      pageSize: this.pagination?.PageSize || PAGE_SIZE,
      statues: 2,
    };
    firstValueFrom(
      this.dataService
        .get(`${treasuryManagementApi}/GetPagedTransferPending`, { params })
        .pipe(
          tap(async (res) => {
            if (res?.Success) {
              this.spinner.hide();
              this.setData(res.Data.Obj);
              await this.InitTable();
            }
          })
        )
    );
  }

  setData(res: any): void {
    this.approvedTransfers = res.PagedResult;
    this.pagination = {
      PageNumber: res.PageNumber,
      PageSize: res.PageSize,
      TotalCount: res.TotalCount,
    };
  }

  page(ev: any) {
    this.pagination.PageNumber = ev;
    this.getApplicationsUnderProcedure();
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteTransfer',
      description: 'areYouSureToDelete',
      name: 'transfer',
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(`${treasuryManagementApi}/DeleteTransfer`, {
              params: { id: item.Id },
            })
            .pipe(
              tap((res) => {
                if (res?.Success) {
                  this.spinner.hide();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getApplicationsUnderProcedure();
                }
              })
            )
        );
      }
    });
  }
}
