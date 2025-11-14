import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import {
  apiUrl,
  generalLookupsApi,
  treasuryManagementApi,
} from '@constants/api.constant';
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
import { Subscription, firstValueFrom, map, tap } from 'rxjs';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { IbsonReportService } from '@services/ibson-report.service';
import { USER_PROFILE } from '@constants/general.constant';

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
    InlineSVGModule,
    EbtikarInputComponent,
    ReactiveFormsModule,
    EbtikarSelectComponent,
  ],
  providers: [DatePipe],
  selector: 'app-inventory-transfers',
  templateUrl: './inventory-transfers.component.html',
})
export class InventoryTransfersComponent implements OnInit {
  inventoryTransfers: any[];
  changedColumns: any;
  filterForm: FormGroup;
  allColumns: any[] = [];
  pagination: IPagination;
  filters: any;
  stores: any;
  userProfile = USER_PROFILE;
  showClearFilters: any;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'inventory-transfers-table';
  defaultStorage = 'inventory-transfers-default-selected';
  printPdfApi = `${apiUrl}/XtraAndPosMobileReport/StorageTransfer`;
  invoice :any;
  defaultSelected: any[] = [
    { field: 'DocNo', header: 'DocNo' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'BranchName', header: 'BranchName' },
    { field: 'TotalInvoice', header: 'TotalInvoice' },
    { field: 'TotalDisc', header: 'TotalDisc' },
    { field: 'TotalInvoiceAfterVat', header: 'TotalInvoiceAfterVat' },
  ];
  ibsonReportService = inject(IbsonReportService);
  route = inject(ActivatedRoute);
  router = inject(Router);
  translate = inject(TranslateService);
  tableService = inject(TableService);
  helpers = inject(HelpersService);
  spinner = inject(NgxSpinnerService);
  dataService = inject(DataService);
  modal = inject(NgbModal);
  toast = inject(ToastService);
  datePipe = inject(DatePipe);
  fb = inject(FormBuilder);
  branchTheme :any ;
  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.inventoryTransfers),
        tap((res) => {
          if (res?.Success) {
            this.setData(res.Data.Obj);
          }
        })
      )
    );
   this.branchTheme= this.helpers.getItemFromLocalStorage(this.userProfile)?.BranchSettings?.InvoiceThem;
   console.log(this.branchTheme)
    this.getStores();
    this.initForm();
    await this.InitTable();
  }

  initForm() {
    let storeid;
    let docno;
    let fromDate;
    let toDate;
    this.filterForm = this.fb.group({
      storeid: [storeid],
      docno: [docno],
      fromDate: [fromDate],
      toDate: [toDate],
    });
  }

  getStores(): void {
    firstValueFrom(
      this.dataService.get(`${generalLookupsApi}/GetStoresForTransfers`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.stores = res.Obj;
          }
        })
      )
    );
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
      this.inventoryTransfers[0],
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

  setData(res: any): void {
    this.inventoryTransfers = res.PagedResult;
    this.pagination = {
      PageNumber: res.PageNumber,
      PageSize: res.PageSize,
      TotalCount: res.TotalCount,
    };
  }

  page(ev: any): void {
    this.pagination.PageNumber = ev;
    this.getInventoryTransfers();
  }
  openReport(rowData: any): void {
    if(this.branchTheme==17){
      firstValueFrom(

        this.dataService.get(`${apiUrl}/XtraAndPos_TreasuryManagement/GetTransferByDocAndBranch?id=${rowData.Id}`).pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.invoice = res.Obj.inv;
              this.ibsonReportService.openSehaInvReport(this.invoice);
            }
          })
        )
      );
    }else{
      this.helpers.printPdf(this.printPdfApi, rowData.Id)
    }
  }
  applyFilter(): void {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.pagination.PageNumber = 1;
    this.helpers.cleanNullValues(this.filters);
    this.getInventoryTransfers();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.pagination.PageNumber = 1;
    this.getInventoryTransfers();
  }

  getInventoryTransfers(): void {
    this.spinner.show();
    let params = {
      ...this.filters,
      pageNumber: this.pagination?.PageNumber,
      pageSize: this.pagination?.PageSize,
      statues: 1,
    };
    firstValueFrom(
      this.dataService
        .get(`${treasuryManagementApi}/GetPagedTransfers`, { params })
        .pipe(
          tap(async (res) => {
            if (res?.Success) {
              this.spinner.hide();
              this.setData(res.Data.Obj);
            }
          })
        )
    );
  }

  delete(id: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteInventoryTransfer',
      description: `areYouSureToDelete`,
      name: `${this.translate.instant('inventoryTransfer')} `,
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(`${apiUrl}/ExtraAndPOS_StorageTransfer/DeleteTransfer`, {
              params: { id },
            })
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getInventoryTransfers();
                }
              })
            )
        );
      }
    });
  }

  export(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_TreasuryManagement/GetTransfersToExcel`)
        .pipe(
          tap((res) => {
            if (res?.Data.IsSuccess) {
              let exportedData = res?.Data?.Obj?.data?.map((obj: any) => {
                let newObj: any = {
                  BranchName: obj.BranchName,
                  CreatedDate: this.datePipe.transform(
                    obj.CreatedDate,
                    'dd/MM/yyyy'
                  )!,
                  TotalInvoice: obj.TotalInvoice,
                  TotalDisc: obj.TotalDisc,
                  TotalInvoiceAfterVat: obj.TotalInvoiceAfterVat,
                };
                return this.helpers.translateObjectKeys(newObj);
              });
              this.helpers.exportToExcel(exportedData, 'التحويلات المخزنية');
            }
          })
        )
    );
  }

  exportById(id: number) {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(`${treasuryManagementApi}/GetTransferByDocAndBranch?id=${id}`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              let exportedData = res?.Obj?.inv?.TransferDetails?.map(
                (obj: any) => {
                  console.log(obj);

                  let newObj: any = {
                    NameAr: obj.NameAr,
                    NameEn: obj.NameEn,
                    unit: obj.UniteName,
                    Price: obj.Price,
                    Quantity: obj.Quantity,
                    TotalPrice: obj.TotalPrice,
                  };
                  return this.helpers.translateObjectKeys(newObj);
                }
              );
              this.helpers.exportToExcel(exportedData, 'التحويل المخزنى');
            }
          })
        )
    );
  }
}
