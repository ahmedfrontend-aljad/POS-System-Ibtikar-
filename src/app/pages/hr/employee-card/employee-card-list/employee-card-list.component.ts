import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { apiUrl } from '@constants/api.constant';
import { DataService } from '@services/data.service';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { ToastService } from '@services/toast-service';
import { MultiSelectModule } from 'primeng/multiselect';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { LoadingService } from '@services/loading.service';
import { HelpersService } from '@services/helpers.service';
import {
  debounceTime,
  distinctUntilChanged,
  firstValueFrom,
  map,
  Subscription,
  tap,
} from 'rxjs';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { CustomTableService } from '@services/custom-table.service';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { CommonModule } from '@angular/common';
import { PAGE_SIZE } from '@constants/general.constant';
import { IPagination } from '@models/IPagination.model';
import { InlineSVGModule } from 'ng-inline-svg-2';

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
    NgbPaginationModule,
    CommonModule,
    ReactiveFormsModule,
    InlineSVGModule,
  ],
  selector: 'app-employee-card-list',
  templateUrl: './employee-card-list.component.html',
})
export class EmployeeCardListComponent implements OnInit, OnDestroy {
  changedColumns: any;
  pageNo = 1;
  pageSize = PAGE_SIZE;
  pagination: IPagination;
  allColumns: any[] = [];
  employeeCardList: any[];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  searchControl = new FormControl();
  tableStorage = 'employee-card-list-table';
  defaultStorage = 'employee-card-list-default-selected';
  defaultSelected: any[] = [
    { field: 'NameAr', header: 'NameAr' },
    { field: 'NameEn', header: 'NameEn' },
    { field: 'CreatedDate', header: 'CreatedDate' },
    { field: 'Notes', header: 'Notes' },
  ];

  modal = inject(NgbModal);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  tableService = inject(CustomTableService);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.employeeCardList),
        tap((res) => {
          if (res.IsSuccess) {
            this.setData(res.Obj);
          }
        })
      )
    );
    this.subs.push(
      this.searchControl.valueChanges
        .pipe(
          distinctUntilChanged(),
          debounceTime(500),
          tap(() => {
            this.pageNo = 1;
            this.getEmployeeCardList();
          })
        )
        .subscribe()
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
        this.employeeCardList[0] ||
          this.defaultSelected.map((obj) => obj.field),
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

  setData(res: any): void {
    this.employeeCardList = res.employees;
    this.pagination = {
      TotalCount: res.totalCount,
    };
  }

  page(ev: any): void {
    this.pageNo = ev;
    this.getEmployeeCardList();
  }

  getEmployeeCardList(): void {
    this.loadingService.start();
    let params: any = {
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    if (this.searchControl?.value) {
      params.searchValue = this.searchControl.value;
    }
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/ExtraAndPOS_Employee/EmployeeManagementInfoPaged`,
          params
        )
        .pipe(
          tap(async (res) => {
            if (res.IsSuccess) {
              this.setData(res.Obj);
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
      title: 'deleteEmployeeCard',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.loadingService.start();
        firstValueFrom(
          this.dataService
            .delete(
              `${apiUrl}/ExtraAndPOS_Employee/DeleteEmployee?id=${item.Id}`
            )
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.loadingService.stop();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getEmployeeCardList();
                }
              })
            )
        );
      }
    });
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe);
  }
}
