import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { ActivatedRoute } from '@angular/router';
import { DataService } from '@services/data.service';
import { countriesApi } from '@constants/api.constant';
import { ToastService } from '@services/toast-service';
import { MultiSelectModule } from 'primeng/multiselect';
import { HelpersService } from '@services/helpers.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { LoadingService } from '@services/loading.service';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { NgbModal, NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { CustomTableService } from '@services/custom-table.service';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AddCountryComponent } from '../add-country/add-country.component';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';

@Component({
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    ButtonModule,
    TranslateModule,
    FormatValuePipe,
    MultiSelectModule,
  ],
  selector: 'app-countries-list',
  templateUrl: './countries-list.component.html',
})
export class CountriesListComponent implements OnInit, OnDestroy {
  countries: any[];
  changedColumns: any;
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'countries-list-table';
  defaultStorage = 'countries-list-default-selected';
  defaultSelected: any[] = [
    { field: 'NameAr', header: 'NameAr' },
    { field: 'NameEn', header: 'NameEn' },
    { field: 'CreatedDate', header: 'CreatedDate' },
    { field: 'Notes', header: 'Notes' },
  ];

  route = inject(ActivatedRoute);
  tableService = inject(CustomTableService);
  translate = inject(TranslateService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  toast = inject(ToastService);
  offcanvasService = inject(NgbOffcanvas);
  modal = inject(NgbModal);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.countries),
        tap((res) => {
          if (res.IsSuccess) {
            this.countries = res.Obj.country;
          }
        })
      )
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
        this.countries[0] || ['NameAr', 'NameEn', 'CreatedDate', 'Notes'],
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

  getCountries(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${countriesApi}/GetCountryService`).pipe(
        tap(async (res) => {
          if (res.IsSuccess) {
            this.countries = res.Obj.country;
            await this.InitTable();
            this.loadingService.stop();
          }
        })
      )
    );
  }

  openCountryDrawer(country?: any): void {
    const offCanvasRef = this.offcanvasService.open(AddCountryComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
    offCanvasRef.componentInstance.country = country;
    offCanvasRef.result.then((result) => {
      if (result) {
        this.getCountries();
      }
    });
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteCountry',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.loadingService.start();
        firstValueFrom(
          this.dataService
            .delete(`${countriesApi}/DeleteCountryService?id=${item.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.loadingService.stop();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getCountries();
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
