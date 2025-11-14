import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import {
  generalLookupsApi,
  nationalitiesApi,
  newClientsApi,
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
  selector: 'app-new-clients-list',
  templateUrl: './new-clients-list.component.html',
  standalone: true,
  styles: `.svg-icon {
  top: 34% !important; 
  right:36% !important;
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
    RouterModule,
  ],
})
export class NewClientsListComponent implements OnInit, OnDestroy {
  pageNo = 1;
  newClients: any;
  changedColumns: any;
  pageSize = PAGE_SIZE;
  allColumns: any[] = [];
  pagination: IPagination;
  searchControl = new FormControl();
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  nationalities: any[] = [];
  titles: any[] = [];
  tableStorage = 'clients-status-table';
  defaultStorage = 'clients-status-default-selected';

  defaultSelected: any[] = [
    { field: 'NameAr', header: 'NameAr' },
    { field: 'NameEn', header: 'NameEn' },
    { field: 'CreatedDate', header: 'CreatedDate' },
    { field: 'Notes', header: 'Notes' },
    { field: 'TitleName', header: 'Title' },
    { field: 'NationalityName', header: 'Nationality' },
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
  private readonly _HttpClient = inject(HttpClient);

  async ngOnInit() {
    localStorage.removeItem(this.defaultStorage);
    localStorage.removeItem(this.tableStorage);

    this.initTable();
    await this.getNationalities();
    await this.getClientsStatus();
    const saved = localStorage.getItem(this.savedFiltersKey);
    if (saved) {
      this.savedFilters = JSON.parse(saved);
    }
    firstValueFrom(
      this.route.data.pipe(
        map((res: any) => res.newClients),
        tap((res: any) => {
          if (res?.IsSuccess) {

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
            this.getNewClients();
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
        this.newClients?.length
          ? this.newClients[0]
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

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteBank',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(`${newClientsApi}/DeleteClientNew?id=${item.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getNewClients();
                }
              })
            )
        );
      }
    });
  }

  setData(res: any) {
    this.newClients = res?.Data.map((item: any) => ({
      ...item,
      NationalityName: this.getNationalityName(item.NationalityId),
      TitleName: item.Title || '',
    }));
    this.pagination = {
      TotalCount: res?.TotalCount,
    };
  }

  getNationalities(): Promise<void> {
    return firstValueFrom(
      this.dataService.get(`${nationalitiesApi}/GetNationalityService`).pipe(
        tap((res: any) => {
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

  page(ev: any): void {
    this.pageNo = ev;
    this.getNewClients();
  }

  getNewClients(): void {
    let formValue: any = {
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    if (this.searchControl?.value) {
      formValue.searchValue = this.searchControl.value;
    }
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(`${newClientsApi}/GetPagedClientNewData`, formValue)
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

  dropdownOpen = false;

  filterInputs: any = {
    StatuesId: null,
    NationalityId: null,
    PhoneNo: '',
    Address: '',
    NameAr: '',
    Email: '',
    Notes: '',
  };

  filterOptions = [
    { key: 'StatuesId', label: 'Status', type: 'select', selected: false },
    {
      key: 'NationalityId',
      label: 'Nationality',
      type: 'select',
      selected: false,
    },
    { key: 'PhoneNo', label: 'Phone Number', type: 'text', selected: false },
    { key: 'Address', label: 'Address', type: 'text', selected: false },
    { key: 'NameAr', label: 'Arabic Name', type: 'text', selected: false },
    { key: 'Email', label: 'Email', type: 'text', selected: false },
    { key: 'Notes', label: 'Notes', type: 'text', selected: false },
  ];

  toggleFilterDropdown() {
    this.dropdownOpen = !this.dropdownOpen;
  }

  statusList: any[] = [];

  applyFilters() {
    const filtersArray: any[] = [];

    this.filterOptions.forEach((field) => {
      if (!field.selected) {
        this.filterInputs[field.key] = null;
      }

      const searchValue = this.filterInputs[field.key];
      if (
        field.selected &&
        searchValue !== undefined &&
        searchValue !== '' &&
        searchValue !== null
      ) {
        filtersArray.push({
          key: field.key,
          value: searchValue,
        });
      }
    });

    if (filtersArray.length === 0) {
      this.getNewClients();
      return;
    }

    this._HttpClient
      .post(`${newClientsApi}/FilterClientNew`, filtersArray)
      .subscribe({
        next: (res: any) => {
          const data = Array.isArray(res?.Obj)
            ? res.Obj
            : Array.isArray(res?.Obj?.Data)
            ? res.Obj.Data
            : [];

          this.newClients = data.map((item: any) => ({
            ...item,
            NationalityName: this.getNationalityName(item.NationalityId),
            TitleName: item.Title || '',
          }));

          this.pagination = { TotalCount: data.length };
        },
        error: (err) => {
          console.error('Filter request failed:', err);
          this.newClients = [];
        },
      });
  }


  async getClientsStatus(): Promise<void> {
    this.spinner.show();

    try {
      const res: any = await firstValueFrom(
        this.dataService.get(`${generalLookupsApi}/ClientStatuesLookup`)
      );

      if (res?.IsSuccess && Array.isArray(res.Obj?.Data)) {
        this.statusList = res.Obj.Data.map((item: any) => ({
          id: item.Id,
          name: this.translate.currentLang === 'ar' ? item.NameAr : item.NameEn,
        }));
      } else {
        this.statusList = [];
      }
    } catch (err) {
      console.error('Failed to load statuses:', err);
    } finally {
      this.spinner.hide();
    }
  }

  savedFilters: any[] = [];
  savedFiltersKey = 'saved-client-filters';
  selectedSavedFilters: any[] = [];

  saveCurrentFilter() {
    const filtersArray: any[] = [];

    this.filterOptions.forEach((field) => {
      const searchValue = this.filterInputs[field.key];
      if (field.selected && searchValue) {
        filtersArray.push({ key: field.key, value: searchValue });
      }
    });

    if (filtersArray.length === 0) {
      this.toast.show(this.translate.instant('filters.noSelected'), {
        classname: Toast.error,
      });
      return;
    }

    const name = prompt(this.translate.instant('Enterthefilternametosaveit'));
    if (!name) return;

    this.savedFilters.push({ name, filters: filtersArray });
    localStorage.setItem(
      this.savedFiltersKey,
      JSON.stringify(this.savedFilters)
    );

    this.toast.show(this.translate.instant('filters.filterSavedSuccessfuly'), {
      classname: Toast.success,
    });
  }

  applySavedFilter(event: any, savedFilter: any) {
    const isChecked = event.target.checked;

    savedFilter.checked = isChecked;

    const activeFilters = this.savedFilters
      .filter((f: any) => f.checked)
      .reduce((acc: any[], f: any) => acc.concat(f.filters), []);

    if (activeFilters.length > 0) {
      this._HttpClient
        .post(`${newClientsApi}/FilterClientNew`, activeFilters)
        .subscribe({
          next: (res: any) => {
            const data = Array.isArray(res?.Obj)
              ? res.Obj
              : Array.isArray(res?.Obj?.Data)
              ? res.Obj.Data
              : [];

            this.newClients = data.map((item: any) => ({
              ...item,
              NationalityName: this.getNationalityName(item.NationalityId),
              TitleName: item.Title || '',
            }));

            this.pagination = { TotalCount: data.length };
          },
          error: (err) => {
            console.error('Filter request failed:', err);
          },
        });
    } else {
      this.getNewClients();
    }
  }
  getFilterCount(filter: any): number {
    if (!filter || !filter.filters) return 0;
    return filter.filters.length;
  }

  deleteAllSavedFilters(): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteBank',
      description: 'areYouSureToDelete',
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        if (res) {
          this.savedFilters = [];
          localStorage.removeItem(this.savedFiltersKey);
          this.toast.show(
            this.translate.instant('filters.deletedAllSuccessfully'),
            {
              classname: Toast.success,
            }
          );
          this.spinner.hide();
        }
      }
    });
  }

  deleteSavedFilter(index: number): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteBank',
      description: 'areYouSureToDelete',
    };
    modalRef.result.then((res) => {
      if (res) {
        this.savedFilters.splice(index, 1);
        localStorage.setItem(
          this.savedFiltersKey,
          JSON.stringify(this.savedFilters)
        );
        this.toast.show(this.translate.instant('filters.deletedSuccessfully'), {
          classname: Toast.success,
        });
      }
    });
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
