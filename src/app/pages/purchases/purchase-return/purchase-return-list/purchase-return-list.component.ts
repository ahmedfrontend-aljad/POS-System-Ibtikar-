import { CommonModule, DatePipe } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { apiUrl, buyInvoiceReturnApi } from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { Toast } from '@enums/toast.enum';
import { IPagination } from '@models/IPagination.model';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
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
import { firstValueFrom, map, Subscription, tap } from 'rxjs';

@Component({
  selector: 'app-purchase-return-list',
  standalone: true,
  imports: [
    TableModule,
    MultiSelectModule,
    ButtonModule,
    TranslateModule,
    FormsModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    CommonModule,
    InlineSVGModule,
    FormatValuePipe,
    RouterModule,
    NgbPaginationModule,
  ],
  providers: [DatePipe],
  templateUrl: './purchase-return-list.component.html',
})
export class PurchaseReturnListComponent implements OnInit, OnDestroy {
  filters: any = {};
  pageNo: number = 1;
  changedColumns: any;
  PurchasesReturnList: any;
  filterForm: FormGroup;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  showClearFilters: boolean;
  _selectedColumns: any[] = [];
  tableStorage = 'purchases-return-table';
  defaultStorage = 'purchases-return-default-selected';
  printPdfApi = `${apiUrl}/XtraAndPos_BuyInvoiceReturnNew/PrintBuyInoviceReturn`;
  defaultSelected: any[] = [
    { field: 'DocNo', header: 'salesInvoices.DocNo' },
    { field: 'BranchName', header: 'BranchName' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'TotalDisc', header: 'TotalDisc' },
    { field: 'TotalInvoiceVatAmount', header: 'TotalInvoiceVatAmount' },
    { field: 'TotalInvoice', header: 'TotalInvoice' },
    { field: 'TotalInvoiceAfterVat', header: 'TotalInvoiceAfterVat' },
  ];

  modal = inject(NgbModal);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  spinner = inject(NgxSpinnerService);
  translate = inject(TranslateService);
  fb = inject(FormBuilder);
  datePipe = inject(DatePipe);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.purchasesReturnList),
        tap((res) => {
          if (res?.IsSuccess) {
            this.setData(res.Obj);
          }
        })
      )
    );
    this.initForm();
    await this.InitTable();
  }

  initForm(): void {
    let fromDate;
    let toDate;
    this.filterForm = this.fb.group({
      fromDate: [fromDate, [Validators.required]],
      toDate: [toDate, [Validators.required]],
    });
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
      this.PurchasesReturnList[0],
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

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deletePurchasesReturn',
      description: 'areYouSureToDelete',
      name: `${this.translate.instant('purchasesReturn')} ${item.DocNo} `,
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(
              `${buyInvoiceReturnApi}/DeleteBuyInvoiceReturn?id=${item.Id}`
            )
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getPurchasesReturnList();
                }
              })
            )
        );
      }
    });
  }

  getPurchasesReturnList(): void {
    this.spinner.show();
    let params = {
      type: 2,
      pageNumber: this.pageNo,
      pageSize: this.pagination.PageSize,
      ...this.filters,
    };
    firstValueFrom(
      this.dataService
        .get(
          `${apiUrl}/XtraAndPos_BuyInvoiceNewService/GetPagedBuyInvoicesList`,
          {
            params,
          }
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              this.setData(res?.Obj);
            }
          })
        )
    );
  }

  page(pageNo: any) {
    this.pageNo = pageNo;
    this.getPurchasesReturnList();
  }

  setData(res: any): void {
    this.PurchasesReturnList = res.list;
    this.pagination = {
      PageSize: PAGE_SIZE,
      TotalCount: res.totalCount,
    };
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.filters = {
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.getPurchasesReturnList();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.getPurchasesReturnList();
  }

  export(): void {
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_BuyInvoiceReturnNew/GetBuyInvoicesReturnListToExcel`,
          this.filters
        )
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              let exportedData = res.Obj?.list?.map((obj: any) => {
                let newObj: any = {
                  'salesInvoices.DocNo': obj.DocNo,
                  BranchName: obj.BranchName,
                  DocDate: this.datePipe.transform(obj.DocDate, 'dd/MM/yyyy')!,
                  TotalInvoice: obj.TotalInvoice,
                  TotalDisc: obj.TotalDisc,
                  TotalInvoiceAfterVat: obj.TotalInvoiceAfterVat,
                };
                return this.helpers.translateObjectKeys(newObj);
              });
              this.helpers.exportToExcel(exportedData, 'مرتجع المشتريات');
            }
          })
        )
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
