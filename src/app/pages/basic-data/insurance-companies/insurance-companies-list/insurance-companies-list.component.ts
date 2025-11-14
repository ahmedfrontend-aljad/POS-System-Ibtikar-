import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { insuranceCompaniesApi } from '@constants/api.constant';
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
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { TableService } from '@services/table.service';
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
import { AddInsuranceCompanyComponent } from '../add-insurance-company/add-insurance-company.component';

@Component({
  selector: 'app-insurance-companies-list',
  templateUrl: './insurance-companies-list.component.html',
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    RouterModule,
    ButtonModule,
    CommonModule,
    FormatValuePipe,
    TranslateModule,
    MultiSelectModule,
    NgbPaginationModule,
    InlineSVGModule,
    ReactiveFormsModule,
  ],
})
export class InsuranceCompaniesListComponent implements OnInit, OnDestroy {
  changedColumns: any;
  insuranceCompanies: any;
  branches: any[];
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  pagination: IPagination;
  searchControl = new FormControl();
  pageNo = 1;
  pageSize = PAGE_SIZE;
  tableStorage = 'insurance-companies-list-table';
  defaultStorage = 'insurance-companies-default-selected';
  defaultSelected: any[] = [
    { field: 'NameAr', header: 'NameAr' },
    { field: 'NameEn', header: 'NameEn' },
    { field: 'BranchName', header: 'BranchName' },
    { field: 'CreatedDate', header: 'CreatedDate' },
    { field: 'ToleranceRatio', header: 'toleranceRatio' },
  ];

  route = inject(ActivatedRoute);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  offcanvasService = inject(NgbOffcanvas);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);
  modal = inject(NgbModal);
  toast = inject(ToastService);
  fb = inject(FormBuilder);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.companies),
        tap((res) => {
          if (res.IsSuccess) {
            this.setData(res);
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
            this.getInsuranceCompanies();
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
    this.allColumns = this.tableService.tableColumns(
      this.insuranceCompanies?.length
        ? this.insuranceCompanies[0]
        : ['NameAr', 'CreatedDate'],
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

  page(ev: any) {
    this.pageNo = ev;
    this.getInsuranceCompanies();
  }

  openDrawer(insuranceCompany?: any): void {
    const offCanvasRef = this.offcanvasService.open(
      AddInsuranceCompanyComponent,
      {
        position: this.translate.currentLang == 'ar' ? 'start' : 'end',
        scroll: true,
        panelClass: 'w-100 w-md-75 w-lg-50',
      }
    );
    offCanvasRef.componentInstance.insuranceCompany = insuranceCompany;
    offCanvasRef.result.then((result) => {
      if (result) {
        this.getInsuranceCompanies();
      }
    });
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteInsuranceCompany',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(
              `${insuranceCompaniesApi}/DeleteInsuranceCompany?id=${item.Id}`
            )
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getInsuranceCompanies();
                }
              })
            )
        );
      }
    });
  }

  getInsuranceCompanies(): void {
    this.spinner.show();
    let params: any = {
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    if (this.searchControl.value) {
      params.searchvalue = this.searchControl.value;
    }
    firstValueFrom(
      this.dataService
        .post(`${insuranceCompaniesApi}/GetInsuranceCompanyPagedList`, null, {
          params,
        })
        .pipe(
          tap((res) => {
            if (res?.Obj) {
              this.setData(res);
              this.spinner.hide();
            }
          })
        )
    );
  }

  setData(res: any): void {
    this.insuranceCompanies = res.Obj.list;
    this.pagination = {
      TotalCount: res.Obj.totalCount,
    };
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe);
  }
}
