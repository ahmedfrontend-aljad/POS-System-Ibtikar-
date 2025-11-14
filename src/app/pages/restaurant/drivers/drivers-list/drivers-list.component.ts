import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Router, RouterModule } from '@angular/router';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { TableModule } from 'primeng/table';
import { MultiSelectModule } from 'primeng/multiselect';
import { ButtonModule } from 'primeng/button';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgxSpinnerService } from 'ngx-spinner';
import { firstValueFrom, Subscription, tap } from 'rxjs';

import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { ToastService } from '@services/toast-service';
import { CustomTableService } from '@services/custom-table.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { Toast } from '@enums/toast.enum';
import { apiUrl } from '@constants/api.constant';
import { PAGE_SIZE, USER_PROFILE } from '@constants/general.constant';
import { IPagination } from '@models/IPagination.model';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    TranslateModule,
    TableModule,
    MultiSelectModule,
    ButtonModule,
    NgbPaginationModule,
    InlineSVGModule,
    RouterModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    FormatValuePipe,
  ],
  providers: [DatePipe],
  selector: 'app-drivers-list',
  templateUrl: './drivers-list.component.html',
})
export class DriversListComponent implements OnInit, OnDestroy {
  pageNo = 1;
  pageSize: number = PAGE_SIZE;
  pagination: IPagination;
  filters: any;
  filterForm: FormGroup;
  showClearFilters: boolean = false;
  drivers: any[] = [];
  _selectedColumns: any[] = [];
  allColumns: any[] = [];
  changedColumns: any;
  subs: Subscription[] = [];
  tableStorage = 'drivers-list-table';
  defaultStorage = 'drivers-list-default-selected';
  vehicleTypes = [
    { Id: 1, NameAr: 'دراجة نارية', NameEn: 'Motorcycle' },
    { Id: 2, NameAr: 'سيارة', NameEn: 'Car' },
  ];
  USER_PROFILE = USER_PROFILE;

  defaultSelected: any[] = [
    { field: 'NameAr', header: 'NameAr' },
    { field: 'Phone', header: 'phone' },
    { field: 'PlateNumber', header: 'plateNumber' },
    { field: 'LicenseNumber', header: 'licenseNumber' },
    { field: 'Address', header: 'address' },
    { field: 'VehicleType', header: 'vehicleType' },
  ];

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  translate = inject(TranslateService);
  helpers = inject(HelpersService);
  tableService = inject(CustomTableService);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);
  modal = inject(NgbModal);
  router = inject(Router);

  async ngOnInit() {
    this.initFilterForm();
    this.getDrivers();
    await this.initTable();
  }

  initFilterForm(): void {
    this.filterForm = this.fb.group({
      nameAr: [''],
      phone: [''],
    });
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
        this.drivers?.length
          ? this.drivers[0]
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

  getDrivers(): void {
    this.spinner.show();
    this.filters = {
      ...this.filterForm.value,
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    this.helpers.cleanNullValues(this.filters);
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPOS_Driver/GetPagedDriverService`, {
          params: { ...this.filters },
        })
        .pipe(
          tap(async (res) => {
            if (res?.Obj) {
              this.setData(res);
              this.spinner.hide();
              await this.initTable();
            }
          })
        )
    );
  }

  setData(res: any): void {
    this.drivers = res.Obj.drivers;
    this.pagination = {
      TotalCount: res.Obj.totalCount,
    };
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.pageNo = 1;
    this.getDrivers();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.pageNo = 1;
    this.getDrivers();
  }

  navigateToAddDriver(): void {
    const branchSetting =
      this.helpers.getItemFromLocalStorage(USER_PROFILE)?.BranchSettings;
    if (branchSetting?.WorkWithRestaurants) {
      this.router.navigate(['drivers/add']);
    } else if (branchSetting?.WbTransport) {
      this.router.navigate(['driversTransport/add']);
    } else {
      this.router.navigate(['driversRentCar/add']);
    }
  }

  getRouteOfDrivers(driverId: number): void {
    const branchSetting =
      this.helpers.getItemFromLocalStorage(USER_PROFILE)?.BranchSettings;
    if (branchSetting?.WorkWithRestaurants) {
      this.router.navigate(['drivers/', driverId]);
    } else if (branchSetting?.WbTransport) {
      this.router.navigate(['driversTransport/', driverId]);
    } else {
      this.router.navigate(['driversRentCar/', driverId]);
    }
  }

  delete(driver: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteDriver',
      description: 'areYouSureToDelete',
      nameAr: `${this.translate.instant('driver')} ${driver.NameAr}`,
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(
              `${apiUrl}/XtraAndPOS_Driver/DeleteDriverService?id=${driver.Id}`
            )
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.toast.show('driverDeletedSuccessfully', {
                    classname: Toast.success,
                  });
                  this.getDrivers();
                  this.spinner.hide();
                }
              })
            )
        );
      }
    });
  }

  getVehicleTypeName(id: number): string {
    const type = this.vehicleTypes.find((t) => t.Id === id);
    return type
      ? this.translate.currentLang === 'ar'
        ? type.NameAr
        : type.NameEn
      : '';
  }

  page(ev: any): void {
    this.pageNo = ev;
    this.getDrivers();
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
