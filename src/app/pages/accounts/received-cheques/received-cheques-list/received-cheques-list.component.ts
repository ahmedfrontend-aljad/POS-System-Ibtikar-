import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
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
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { receivedChequesApi } from '@constants/api.constant';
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
  selector: 'app-received-cheques-list',
  standalone: true,
  imports: [
    CommonModule,
    TableModule,
    ButtonModule,
    MultiSelectModule,
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    FormsModule,
    InlineSVGModule,
    RouterModule,
    FormatValuePipe,
    NgbPaginationModule,
    EbtikarSelectComponent,
  ],
  templateUrl: './received-cheques-list.component.html',
})
export class ReceivedChequesListComponent implements OnInit {
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  changedColumns: any;
  allColumns: any[] = [];
  receivedChequesList: any[] = [];
  filterForm: FormGroup;
  showClearFilters: boolean;
  filters: any;
  pagination: IPagination;
  pageNo: number = 1;
  tableStorage = 'received-cheques-list-table';
  defaultStorage = 'received-cheques-list-default-selected';
  defaultSelected: any[] = [
    { field: 'DocNo', header: 'serial' },
    { field: 'BranchName', header: 'BranchName' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'NameAr', header: 'DocName' },
    { field: 'EquivalentPrice', header: 'TotalAmount' },
  ];
  chequesStatues = [
    { name: 'notCollected', value: 1 },
    { name: 'collected', value: 2 },
    { name: 'mogayer', value: 3 },
    { name: 'return', value: 4 },
  ];

  route = inject(ActivatedRoute);
  tableService = inject(TableService);
  spinner = inject(NgxSpinnerService);
  translate = inject(TranslateService);
  dataService = inject(DataService);
  toast = inject(ToastService);
  modal = inject(NgbModal);
  helpers = inject(HelpersService);
  fb = inject(FormBuilder);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.receivedChequesList),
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
      this.receivedChequesList[0],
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
  initForm(): void {
    let fromDate;
    let toDate;
    let docno;
    let statues;
    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      docno: [docno],
      statues: [statues],
    });
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.helpers.cleanNullValues(this.filters);
    this.getReceivedCheques();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.pageNo = 1;
    this.getReceivedCheques();
  }

  setData(res: any) {
    this.receivedChequesList = res.TreasuryTransactions;
    this.pagination = {
      PageSize: PAGE_SIZE,
      TotalCount: res.TotalCount,
    };
  }

  page(ev: any) {
    this.pageNo = ev;
    this.getReceivedCheques();
  }

  getReceivedCheques(): void {
    this.spinner.show();
    let formValue = {
      pageNumber: this.pageNo,
      pageSize: this.pagination.PageSize,
      ...this.filters,
    };
    firstValueFrom(
      this.dataService
        .post(`${receivedChequesApi}/GetPagedChequeInList`, formValue)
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

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteReceivedCheque',
      description: 'areYouSureToDelete',
      name: `${this.translate.instant('receivedChequeNumber')} ${item.DocNo} `,
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(`${receivedChequesApi}/DeleteChequeIn?id=${item.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getReceivedCheques();
                }
              })
            )
        );
      }
    });
  }
}
