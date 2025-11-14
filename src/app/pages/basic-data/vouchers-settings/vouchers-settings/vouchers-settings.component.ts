import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { NgxSpinnerService } from 'ngx-spinner';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { MultiSelectModule } from 'primeng/multiselect';
import { HelpersService } from '@services/helpers.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { screenSettingsApi } from '@constants/api.constant';
import { Subscription, firstValueFrom, map, tap } from 'rxjs';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { NgbModal, NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { CustomTableService } from '@services/custom-table.service';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';

@Component({
  selector: 'app-vouchers-settings',
  templateUrl: './vouchers-settings.component.html',
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    RouterModule,
    ButtonModule,
    FormatValuePipe,
    TranslateModule,
    MultiSelectModule,
  ],
})
export class VouchersSettingsComponent implements OnInit, OnDestroy {
  changedColumns: any;
  allColumns: any[] = [];
  vouchersSettings: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'vouchers-settings-table';
  defaultStorage = 'vouchers-settings-default-selected';
  defaultSelected: any[] = [
    { field: 'NameAr', header: 'NameAr' },
    { field: 'NameEn', header: 'NameEn' },
    { field: 'CreatedDate', header: 'CreatedDate' },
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

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.vouchersSettings),
        tap((res) => {
          if (res?.IsSuccess) {
            this.vouchersSettings = res.Obj;
          }
        })
      )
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
        this.vouchersSettings?.length
          ? this.vouchersSettings[0]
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

  delete(screenSetting: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteVoucherSetting',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(screenSetting),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(
              `${screenSettingsApi}/DeleteScreenSetting?id=${screenSetting.Id}`
            )
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getVouchersSettings();
                }
              })
            )
        );
      }
    });
  }

  getVouchersSettings(): void {
    firstValueFrom(
      this.dataService.get(`${screenSettingsApi}/TreasurySettingGetAll`).pipe(
        tap(async (res) => {
          if (res?.IsSuccess) {
            this.vouchersSettings = res.Obj;
            await this.initTable();
          }
        })
      )
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
