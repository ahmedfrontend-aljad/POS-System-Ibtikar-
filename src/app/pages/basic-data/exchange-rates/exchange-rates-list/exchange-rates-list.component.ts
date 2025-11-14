import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { currenciesApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbModal, NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { TableService } from '@services/table.service';
import { ToastService } from '@services/toast-service';
import { NgxSpinnerService } from 'ngx-spinner';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { AddExchangeRateComponent } from '../add-exchange-rate/add-exchange-rate.component';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { FormsModule } from '@angular/forms';
import { FormatValuePipe } from '@pipes/format-value.pipe';

@Component({
  selector: 'app-exchange-rates-list',
  standalone: true,
  imports: [
    TranslateModule,
    TableModule,
    ButtonModule,
    MultiSelectModule,
    FormsModule,
    FormatValuePipe,
  ],
  templateUrl: './exchange-rates-list.component.html',
})
export class ExchangeRatesListComponent implements OnInit, OnDestroy {
  changedColumns: any;
  allColumns: any[] = [];
  exchangeRates: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'exchange-rates-table';
  defaultStorage = 'exchange-rates-default-selected';
  defaultSelected: any[] = [
    { field: 'CurrencyName', header: 'currencyName' },
    { field: 'CreatedDate', header: 'CreatedDate' },
    { field: 'ExchangeRate', header: 'ExchangeRate' },
  ];

  modal = inject(NgbModal);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  spinner = inject(NgxSpinnerService);
  translate = inject(TranslateService);
  offcanvasService = inject(NgbOffcanvas);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.exchangeRates),
        tap((res) => {
          if (res?.IsSuccess) {
            this.exchangeRates = res.Obj.All;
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
    this.allColumns = this.tableService.tableColumns(
      this.exchangeRates[0],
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

  openDrawer(exchangeRate?: any): void {
    const offCanvasRef = this.offcanvasService.open(AddExchangeRateComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
    offCanvasRef.componentInstance.exchangeRate = exchangeRate;
    offCanvasRef.result.then((result) => {
      if (result) {
        this.getExchangeRates();
      }
    });
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteExchangeRate',
      description: 'areYouSureToDelete',
      name: `${this.translate.instant('ExchangeRate')} ${item.CurrencyName}`,
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(`${currenciesApi}/DeleteCurrencyExchange?id=${item.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getExchangeRates();
                }
              })
            )
        );
      }
    });
  }

  getExchangeRates(): void {
    firstValueFrom(
      this.dataService.get(`${currenciesApi}/CurrencyExchangeInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.exchangeRates = res.Obj.All;
          }
        })
      )
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
