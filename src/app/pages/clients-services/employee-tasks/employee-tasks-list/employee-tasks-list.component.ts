import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { employeeTasksApi, generalLookupsApi } from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { Toast } from '@enums/toast.enum';
import { IPagination } from '@models/IPagination.model';
import {
  NgbModal,
  NgbOffcanvas,
  NgbPaginationModule,
} from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { CustomTableService } from '@services/custom-table.service';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { ToastService } from '@services/toast-service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgxSpinnerService } from 'ngx-spinner';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import {
  debounceTime,
  distinctUntilChanged,
  firstValueFrom,
  map,
  Subscription,
  tap,
} from 'rxjs';
import { AddEmployeeTaskComponent } from '../add-employee-task/add-employee-task.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';

@Component({
  selector: 'app-employee-tasks-list',
  templateUrl: './employee-tasks-list.component.html',
  standalone: true,
  styles: `.svg-icon {
    right: 0% !important;

    top: 35% !important;
}`,
  imports: [
    TableModule,
    FormsModule,
    ButtonModule,
    CommonModule,
    TranslateModule,
    FormatValuePipe,
    MultiSelectModule,
    NgbPaginationModule,
    InlineSVGModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
  ],
})
export class EmployeeTasksListComponent implements OnInit, OnDestroy {
  pageNo = 1;
  employeeTasks: any;
  changedColumns: any;
  pageSize = PAGE_SIZE;
  allColumns: any[] = [];
  pagination: IPagination;
  filterForm: FormGroup;
  showClearFilters = false;
  filters: any;
  searchControl = new FormControl();
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  pageInit: any;
  tableStorage = 'employee-tasks-table';
  defaultStorage = 'employee-tasks-default-selected';
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  defaultSelected: any[] = [
    { field: 'No', header: 'No' },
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
  spinner = inject(NgxSpinnerService);
  translate = inject(TranslateService);
  offcanvasService = inject(NgbOffcanvas);
  tableService = inject(CustomTableService);
  fb = inject(FormBuilder);

  async ngOnInit() {
    this.employeeTaskInit();
    this.initForm();
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.employeeTasks),
        tap((res) => {
          if (res?.IsSuccess) {
            this.setData(res.Obj);
            console.log(res.Obj.Data);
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
            this.getEmployeeTasks();
          })
        )
        .subscribe()
    );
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
        this.employeeTasks?.length
          ? this.employeeTasks[0]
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

  openDrawer(employeeTask?: any): void {
    const offCanvasRef = this.offcanvasService.open(AddEmployeeTaskComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
    offCanvasRef.componentInstance.employeeTask = employeeTask;
    offCanvasRef.result.then((result) => {
      if (result) {
        this.getEmployeeTasks();
      }
    });
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteTask',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(`${employeeTasksApi}/DeleteEmployeeTask?id=${item.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getEmployeeTasks();
                }
              })
            )
        );
      }
    });
  }

  setData(res: any) {
    this.employeeTasks = res?.Data;
    this.pagination = {
      TotalCount: res?.TotalCount,
    };
  }

  employeeTaskInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${employeeTasksApi}/EmployeeTaskInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.spinner.hide();
            this.pageInit = res?.Obj;
          }
        })
      )
    );
  }

  page(ev: any): void {
    this.pageNo = ev;
    this.getEmployeeTasks();
  }

  initForm(): void {
    let toDate;
    let fromDate;
    let clientId;
    let docno;
    let employeeId;
    this.filterForm = this.fb.group({
      toDate: [toDate],
      clientId: [clientId],
      fromDate: [fromDate],
      docno: [docno],
      employeeId: [employeeId],
    });
  }

  applyFilter() {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.helpers.cleanNullValues(this.filters);
    this.getEmployeeTasks();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.getEmployeeTasks();
    this.showClearFilters = false;
  }

  getEmployeeTasks(): void {
    let formValue: any = {
      ...this.filters,
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    if (this.searchControl?.value) {
      formValue.searchValue = this.searchControl.value;
    }
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(`${employeeTasksApi}/GetPagedEmployeeTaskData`, formValue)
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

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
