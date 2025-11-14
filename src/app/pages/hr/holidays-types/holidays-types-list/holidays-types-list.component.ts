import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { MultiSelectModule } from 'primeng/multiselect';
import { HelpersService } from '@services/helpers.service';
import { holidaysTypesApi } from '@constants/api.constant';
import { LoadingService } from '@services/loading.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { NgbModal, NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { CustomTableService } from '@services/custom-table.service';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';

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
  ],
  selector: 'app-holidays-types-list',
  templateUrl: './holidays-types-list.component.html',
})
export class HolidaysTypesListComponent implements OnInit, OnDestroy {
  changedColumns: any;
  allColumns: any[] = [];
  holidaysTypesList: any[];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'holidays-types-list-table';
  defaultStorage = 'holidays-types-list-default-selected';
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
        map((res) => res.holidaysTypes),
        tap((res) => {
          if (res.IsSuccess) {
            this.holidaysTypesList = res.Obj.vac;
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
        this.holidaysTypesList[0] ||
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

  getHolidaysTypes(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .get(`${holidaysTypesApi}/GetEmpVacationTypesService`)
        .pipe(
          tap(async (res) => {
            if (res.IsSuccess) {
              this.holidaysTypesList = res.Obj.vac;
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
      title: 'deleteHolidayType',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.loadingService.start();
        firstValueFrom(
          this.dataService
            .delete(
              `${holidaysTypesApi}/DeleteEmpVacationTypesService?id=${item.Id}`
            )
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.loadingService.stop();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getHolidaysTypes();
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
