import {
  FormGroup,
  FormsModule,
  FormBuilder,
  ReactiveFormsModule,
} from '@angular/forms';
import {
  apiUrl,
  branchesApi,
  treasuryManagementApi,
} from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { NgxSpinnerService } from 'ngx-spinner';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { PAGE_SIZE } from '@constants/general.constant';
import { IPagination } from '@models/IPagination.model';
import { MultiSelectModule } from 'primeng/multiselect';
import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { HelpersService } from '@services/helpers.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { Subscription, firstValueFrom, map, tap } from 'rxjs';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { CustomTableService } from '@services/custom-table.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';

@Component({
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    RouterModule,
    ButtonModule,
    CommonModule,
    TranslateModule,
    FormatValuePipe,
    InlineSVGModule,
    MultiSelectModule,
    NgbPaginationModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
  ],
  providers: [DatePipe],
  selector: 'app-manual-restrictions-list',
  templateUrl: './manual-restrictions-list.component.html',
})
export class ManualRestrictionsListComponent implements OnInit {
  pageNo = 1;
  filters: any;
  branches: any[];
  changedColumns: any;
  filterForm: FormGroup;
  allColumns: any[] = [];
  pagination: IPagination;
  showClearFilters: boolean;
  subs: Subscription[] = [];
  manualRestrictionsList: any;
  _selectedColumns: any[] = [];
  tableStorage = 'manual-restrictions-list-table';
  defaultStorage = 'manual-restrictions-list-default-selected';
  financialSettingsApi = `${apiUrl}/XtraAndPOS_FinanceSettings/AccountsSearch`;
  defaultSelected: any[] = [
    { field: 'DocNo', header: 'serial' },
    { field: 'BranchName', header: 'BranchName' },
    { field: 'CostCenterName', header: 'costCenter' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'DocName', header: 'DocName' },
    { field: 'DrAmount', header: 'DrAmount' },
    { field: 'CrAmount', header: 'CrAmount' },
  ];

  fb = inject(FormBuilder);
  modal = inject(NgbModal);
  datePipe = inject(DatePipe);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);
  translate = inject(TranslateService);
  tableService = inject(CustomTableService);

  async ngOnInit() {
    this.getBranches();
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.manualRestrictions),
        tap((res) => {
          if (res.Success) {
            this.setData(res.Data.Obj);
          }
        })
      )
    );
    this.initForm();
    await this.initTable();
  }

  async initTable() {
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
        this.manualRestrictionsList?.length
          ? this.manualRestrictionsList[0]
          : this.defaultSelected.map((col) => col.field),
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

  getBranches(): void {
    firstValueFrom(
      this.dataService.get(`${branchesApi}/GetAllForDropDown`).pipe(
        tap((res) => {
          this.branches = res;
        })
      )
    );
  }

  initForm(): void {
    let fromDate;
    let toDate;
    let DocNo;
    let branchid;
    let AccTreeId;
    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      DocNo: [DocNo],
      branchid: [branchid],
      AccTreeId: [AccTreeId],
    });
  }

  setData(res: any): void {
    this.manualRestrictionsList = res.TreasuryTransactions;
    this.pagination = {
      PageSize: PAGE_SIZE,
      TotalCount: res.TotalCount,
    };
  }

  page(ev: any) {
    this.pageNo = ev;
    this.getManualRestrictions();
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.getManualRestrictions();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.pageNo = 1;
    this.getManualRestrictions();
  }

  getManualRestrictions(): void {
    this.spinner.show();
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
      pageNumber: this.pageNo,
      pageSize: this.pagination.PageSize,
    };
    this.helpers.cleanNullValues(this.filters);
    firstValueFrom(
      this.dataService
        .get(`${treasuryManagementApi}/GetPagedGeneralLedgerList`, {
          params: {
            ...this.filters,
          },
        })
        .pipe(
          tap((res) => {
            if (res?.Success) {
              this.spinner.hide();
              this.setData(res.Data.Obj);
            }
          })
        )
    );
  }

  downloadPdf(id: number): void {
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/GLReport/PrintGLSettlement?id=${id}`, null)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.helpers.getPdfFromBase64(
                res.Obj.LayoutData,
                res.Obj?.DisplayName
              );
            }
          })
        )
    );
  }

  delete(item: any) {
    let formData = {
      status: 0,
      docId: item.Id,
      DocNo: 0,
      type: '',
      docDate: item.DocDate,
      fromDate: new Date(),
      toDate: new Date(),
      creditValue: 0,
    };
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteManualRestriction',
      description: 'areYouSureToDelete',
      name: `${this.translate.instant('restrictionNumber')} ${item.DocNo} `,
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .post(`${apiUrl}/ExtraAndPOS_Gl/Delete`, formData)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getManualRestrictions();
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
        .post(`${apiUrl}/XtraAndPos_TreasuryManagement/GlDataToExcel`, null)
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              let exportedData = res.Obj?.Data?.map((obj: any) => {
                let newObj: any = {
                  serial: obj.DocNo,
                  BranchName: obj.BranchName,
                  costCenter: obj.CostCenterName,
                  DocDate: this.datePipe.transform(obj.DocDate, 'dd/MM/yyyy')!,
                  DocName: obj.DocName,
                  CrAmount: obj.CrAmount,
                  DrAmount: obj.DrAmount,
                  notes: obj.Notes,
                };
                return this.helpers.translateObjectKeys(newObj);
              });
              this.helpers.exportToExcel(exportedData, 'القيود اليومية');
            }
          })
        )
    );
  }
}
