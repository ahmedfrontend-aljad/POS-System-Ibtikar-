import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import {
  apiUrl,
  clientsApi,
  generalLookupsApi,
  nationalitiesApi,
} from '@constants/api.constant';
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
import { LoadingService } from '@services/loading.service';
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

@Component({
  standalone: true,
  styles: `.svg-icon {
  top: 52% !important;
}`,
  imports: [
    FormsModule,
    TableModule,
    ButtonModule,
    CommonModule,
    RouterModule,
    TranslateModule,
    FormatValuePipe,
    InlineSVGModule,
    MultiSelectModule,
    NgbPaginationModule,
    ReactiveFormsModule,
    EbtikarSelectComponent,
  ],
  selector: 'app-clients-list',
  templateUrl: './clients-list.component.html',
})
export class ClientsListComponent implements OnInit, OnDestroy {
  pageNo = 1;
  clients: any[];
  filterForm: FormGroup;
  changedColumns: any;
  pageSize = PAGE_SIZE;
  allColumns: any[] = [];
  pagination: IPagination;
  salesPersons: any;
  filters: any;
  showClearFilters: any;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  clientGroups: any[];
  nationalities: any[] = [];
  titles: any[] = [];
  originalData: any[] = [];
  filterInputs: Record<string, string> = {};

  isClientCrmPage: boolean;
  searchControl = new FormControl();
  tableStorage = 'clients-list-table';
  defaultStorage = 'clients-list-default-selected';
  defaultSelected: any[] = [
    { field: 'NameAr', header: 'NameAr' },
    { field: 'NameEn', header: 'NameEn' },
    { field: 'CreatedDate', header: 'CreatedDate' },
    { field: 'BranchName', header: 'BranchName' },
    { field: 'Notes', header: 'Notes' },
    { field: 'TitleName', header: 'Title' },
    { field: 'NationalityName', header: 'Nationality' },
  ];
  requiredExcelCols = [
    'الاسم عربي *',
    'الاسم انجليزي',
    'الكود',
    'كود المجموعه',
    'معرف المندوب',
    'الرقم الضريبي',
    'العنوان الوطني',
     'كود الحساب'
  ];

  vatClient = [
    { name: 'yes', value: true },
    { name: 'no', value: false },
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
  loadingService = inject(LoadingService);
  fb = inject(FormBuilder);
  router = inject(Router);

  async ngOnInit() {
    this.isClientCrmPage = this.router.url.includes('clients-crm');

    this.getSalesPersons();
    this.getClientGroup();
    this.getNationalities();

    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.clients),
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
            this.getClients();
          })
        )
        .subscribe()
    );

    this.initForm();
    await this.initTable();
    this.getClients();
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
        this.clients?.length
          ? this.clients[0]
          : this.defaultSelected.map((col) => col.field),
        this.defaultSelected,
        this.defaultStorage,
        this._selectedColumns
      );
    // const sampleObj = this.clients?.length ? { ...this.clients[0] } : {};
    // this.defaultSelected.forEach((col) => {
    //   if (!(col.field in sampleObj)) sampleObj[col.field] = '';
    // });
    // [this.allColumns, this.changedColumns, this._selectedColumns] =
    //   await this.tableService.initTableColumns(
    //     sampleObj,
    //     this.defaultSelected,
    //     this.defaultStorage,
    //     this._selectedColumns
    //   );
    // this.defaultSelected.forEach((ds) => {
    //   if (!this._selectedColumns.some((c: any) => c.field === ds.field)) {
    //     this._selectedColumns.push(ds);
    //   }
    // });
  }

  getNationalityName(id: number): string {
    return this.nationalities.find((n) => n.nationalityId === id)?.label || '';
  }

  getTitleName(id: any): string {
    if (!id) return '';
    const t = this.titles?.find((x) => x.Id === id);
    if (t)
      return this.translate.currentLang === 'ar'
        ? t.NameAr || t.Name
        : t.NameEn || t.Name;
    return String(id);
  }

  getNationalities(): void {
    firstValueFrom(
      this.dataService.get(`${nationalitiesApi}/GetNationalityService`).pipe(
        tap((res) => {
          if (res?.Obj?.nationality && Array.isArray(res.Obj.nationality)) {
            this.nationalities = res.Obj.nationality.map((item: any) => ({
              nationalityId: item.Id,
              label: item.NameAr,
            }));
          } else {
            this.nationalities = [];
          }
        })
      )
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

  getSalesPersons(): void {
    firstValueFrom(
      this.dataService.get(`${generalLookupsApi}/GetSalesPersons`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.salesPersons = res.Obj;
          }
        })
      )
    );
  }

  initForm() {
    let salesManId;
    let isvat;
    let groupId;
    // let toDate;
    this.filterForm = this.fb.group({
      salesManId: [salesManId],
      isvat: [isvat],
      groupId: [groupId],
      // toDate: [toDate],
    });
  }

  getClientGroup(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/ExtraAndPOS_Gl/AccountStatementInfo`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.clientGroups = res.Obj.clientGroupss;
            }
          })
        )
    );
  }
  applyFilter(): void {
    this.showClearFilters = true;
    this.pageNo = 1;
    this.getClients();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.searchControl.reset();
    this.showClearFilters = false;
    this.pageNo = 1;
    this.getClients();
  }

  getClients(): void {
    this.spinner.show();

    const formValue = {
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
      ...this.filterForm.value,
      searchValue: this.searchControl.value || '',
    };

    firstValueFrom(
      this.dataService.post(`${clientsApi}/GetPagedClientData`, formValue).pipe(
        tap((res) => {
          this.spinner.hide();
          if (res?.IsSuccess) {
            this.setData(res.Obj);
          }
        })
      )
    );
  }

  setData(res: any): void {
    this.clients = res.PagedResult.map((c: any) => ({
      ...c,
      NationalityName: this.getNationalityName(c.NationalityId),
      TitleName: this.getTitleName(c.Title),
    }));
    this.originalData = [...(res?.Data || [])];
    this.pagination = { TotalCount: res.TotalCount };
  }

  page(ev: any): void {
    this.pageNo = ev;
    this.getClients();
  }

  delete(clientGroup: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteGroup',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(clientGroup),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(`${clientsApi}/DeleteClient?id=${clientGroup.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getClients();
                }
              })
            )
        );
      }
    });
  }

  async importFile(ev: any): Promise<void> {
    const fileInput = ev.target;
    const file: File = fileInput.files[0];

    if (!file) return;
    const { headers, rows } = await this.helpers.importFromExcel(file);

    if (this.helpers.validateExcelColumns(headers, this.requiredExcelCols)) {
      const transformedRows = rows.map((row: any) =>
        this.transformRowData(row)
      );
      // const validRows = transformedRows.filter(
      //   (x) => x.nameAr && x.nameEn && x.code
      // );
      this.uploadItems(transformedRows);
    } else {
      alert('الملف لا يحتوي على الأعمدة المطلوبة: namear, nameen, code');
    }

    fileInput.value = '';
  }

  transformRowData(row: any): any {
    console.log(row);
    return {
      nameAr: String(row['الاسم عربي *'] || '').trim(),
      nameEn: String(row['الاسم انجليزي'] || '').trim(),
      clientCode: String(row['الكود'] || '').trim(),
      groupId: row['كود المجموعه'] || 0,
      salespersonId: row['معرف المندوب'] || 0,
      taxNo: String(row['الرقم الضريبي'] || '').trim(),
      nationalAddress: String(row['العنوان الوطني'] || '').trim(),
      acctreeCode: String(row['كود الحساب'] || '').trim(),

    };
  }

  uploadItems(dataList: any): void {
    this.loadingService.start();

    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPOS_ClientNew/UploadClientFromExcel`, dataList)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              console.log(res);
              if (
                res.Obj.insertedItems?.length > 0 &&
                res.Obj.duplicateItems?.length == 0
              ) {
                this.toast.show(Toast.added, {
                  classname: Toast.success,
                });
              } else if (
                res.Obj.insertedItems?.length > 0 &&
                res.Obj.duplicateItems?.length > 0
              ) {
                this.toast.show('failedItemsUploaded', {
                  classname: Toast.success,
                });
                let failedItems = res?.Obj?.duplicateItems.map((item: any) => {
                  return { 'Failed ': ` ${item}  duplicated` };
                });
                this.helpers.exportToExcel(failedItems, 'Failed Items');
              } else if (
                res.Obj.insertedItems?.length == 0 &&
                res.Obj.duplicateItems?.length > 0
              ) {
                this.toast.show('failedItemsUploaded', {
                  classname: Toast.error,
                });
                let failedItems = res?.Obj?.duplicateItems.map((item: any) => {
                  return { 'Failed ': ` ${item}  duplicated` };
                });
                this.helpers.exportToExcel(failedItems, 'Failed Items');
              }

              this.getClients();
            } else {
              this.loadingService.stop();
              this.toast.show(Toast.error, {
                classname: Toast.error,
              });
              console.log('فشل في رفع البيانات');
            }
          })
        )
    );
  }

  dropdownOpen = false;

  filterOptions = [
    { label: 'NameAr', value: 'NameAr', selected: false },
    { label: 'ID/No', value: 'No', selected: false },
    { label: 'Branch Id', value: 'BranchId', selected: false },
    { label: 'Company Id', value: 'CompanyId', selected: false },
    { label: 'Is Active', value: 'IsActive', selected: false },
    { label: 'Created By', value: 'CreatedBy', selected: false },
    { label: 'Created Date', value: 'CreatedDate', selected: false },
    { label: 'Is Updated', value: 'IsUpdated', selected: false },
    { label: 'Notes', value: 'Notes', selected: false },
    { label: 'Lead Owner', value: 'LeadOwner', selected: false },
  ];

  toggleFilterDropdown() {
    this.dropdownOpen = !this.dropdownOpen;
  }

  applyFilters(): void {
    this.applyFilter();
  }

  export(): void {
    this.spinner.show();

    this.helpers.cleanNullValues(this.filterForm.value);
    this.filters = {
      ...this.filterForm.value,
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    if (this.searchControl?.value) {
      this.filters.searchValue = this.searchControl.value;
    }
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPOS_ClientNew/GetClientData`, this.filters)
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              console.log(res);
              this.spinner.hide();
              let exportedData = res.Obj?.Data?.map((obj: any) => {
                let newObj: any = {
                  NameAr: obj.NameAr,
                  NameEn: obj.NameEn,
                  ClientCode: obj.ClientCode,
                  taxNo: obj.TaxNo,
                  commercialNo: obj.CommercialNo,
                  clientGroup: obj.CustomerGroupName,
                  Notes: obj.Notes,
                  // DocDate: this.datePipe.transform(obj.DocDate, 'dd/MM/yyyy')!,
                };
                return this.helpers.translateObjectKeys(newObj);
              });
              this.helpers.exportToExcel(exportedData, 'العملاء');
            }
          })
        )
    );
  }

  printPdf(): void {
    this.spinner.show();
    this.helpers.cleanNullValues(this.filterForm.value);
    this.filters = {
      ...this.filterForm.value,
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    if (this.searchControl?.value) {
      this.filters.searchValue = this.searchControl.value;
    }
    console.log(this.filters);
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPOS_ClientNew/PrintClientData`, this.filters)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              this.helpers.getPdfFromBase64(
                res.Obj.LayoutData,
                res.Obj?.DisplayName
              );
            }
          })
        )
    );
  }

  
  // DeleteAll(): void {
  //   this.spinner.show();
  //   firstValueFrom(
  //     this.dataService
  //       .delete(`${apiUrl}/XtraAndPOS_ClientNew/DeleteAllClient`)
  //       .pipe(
  //         tap((res) => {
  //           if (res?.IsSuccess) {
  //             console.log(res);
  //                           this.spinner.hide();

  //                               this.getClients();
  //           }
  //         })
  //       )
  //   );
  // }

    DeleteAll(): void {
   
       const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteClient',
      description: `areYouSureToDeleteAll`,
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(`${apiUrl}/XtraAndPOS_ClientNew/DeleteAllClient`
            )
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getClients();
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
