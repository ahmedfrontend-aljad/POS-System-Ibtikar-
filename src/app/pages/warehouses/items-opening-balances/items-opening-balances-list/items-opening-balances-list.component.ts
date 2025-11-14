import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { NgxSpinnerService } from 'ngx-spinner';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { TableService } from '@services/table.service';
import { MultiSelectModule } from 'primeng/multiselect';
import { PAGE_SIZE } from '@constants/general.constant';
import { IPagination } from '@models/IPagination.model';
import { CommonModule, DatePipe } from '@angular/common';
import { FormBuilder, FormsModule } from '@angular/forms';
import { Component, inject, OnInit } from '@angular/core';
import { HelpersService } from '@services/helpers.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { itemsOpeningBalancesApi } from '@constants/api.constant';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';

@Component({
  standalone: true,
  imports: [
    FormsModule,
    TableModule,
    ButtonModule,
    RouterModule,
    CommonModule,
    FormatValuePipe,
    InlineSVGModule,
    TranslateModule,
    MultiSelectModule,
    NgbPaginationModule,
  ],
  providers: [DatePipe],
  selector: 'app-items-opening-balances-list',
  templateUrl: './items-opening-balances-list.component.html',
})
export class ItemsOpeningBalancesListComponent implements OnInit {
  pageNo = 1;
  changedColumns: any;
  pageSize = PAGE_SIZE;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  itemsOpeningBalancesList: any;
  tableStorage = 'items-opening-balances-table';
  defaultStorage = 'items-opening-balances-default-selected';
  defaultSelected: any[] = [
    { field: 'DocNo', header: 'DocNo' },
    { field: 'BranchName', header: 'BranchName' },
    { field: 'StoreName', header: 'StoreName' },
  ];

  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  tableService = inject(TableService);
  spinner = inject(NgxSpinnerService);
  modal = inject(NgbModal);
  toast = inject(ToastService);
  fb = inject(FormBuilder);
  datePipe = inject(DatePipe);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.itemsOpeningBalances),
        tap((res) => {
          if (res?.IsSuccess) {
            console.log(res);

            this.setData(res);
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
      this.itemsOpeningBalancesList?.length
        ? this.itemsOpeningBalancesList[0]
        : [],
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

  columnsReorder(ev: any): void {
    this._selectedColumns = ev.columns;
    this.helpers.setItemToLocalStorage(this.defaultStorage, ev.columns);
  }

  page(ev: any) {
    this.pageNo = ev;
    this.getItemsOpeningBalances();
  }

  getItemsOpeningBalances(): void {
    this.spinner.show();
    let params = {
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    firstValueFrom(
      this.dataService
        .post(`${itemsOpeningBalancesApi}/GetOpenBalancePaged`, null, {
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
    this.itemsOpeningBalancesList = res.Obj.Data;
    this.pagination = {
      TotalCount: res.Obj.TotalRecords,
    };
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteItemOpeningBalance',
      description: `areYouSureToDelete`,
      name: `${this.translate.instant('itemOpeningBalanceNo')} ${item.DocNo} `,
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(
              `${itemsOpeningBalancesApi}/DeleteOpenBalance?id=${item.Id}`
            )
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getItemsOpeningBalances();
                }
              })
            )
        );
      }
    });
  }
}
