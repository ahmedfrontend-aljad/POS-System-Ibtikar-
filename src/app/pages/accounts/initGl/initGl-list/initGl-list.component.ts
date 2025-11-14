import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { NgxSpinnerService } from 'ngx-spinner';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { initGlApi } from '@constants/api.constant';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { IPagination } from '@models/IPagination.model';
import { MultiSelectModule } from 'primeng/multiselect';
import { PAGE_SIZE } from '@constants/general.constant';
import { HelpersService } from '@services/helpers.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { CustomTableService } from '@services/custom-table.service';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';

@Component({
  selector: 'app-init-gl-list',
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    ButtonModule,
    RouterModule,
    CommonModule,
    TranslateModule,
    FormatValuePipe,
    InlineSVGModule,
    MultiSelectModule,
    NgbPaginationModule,
  ],
  templateUrl: './initGl-list.component.html',
})
export class InitGlListComponent implements OnInit, OnDestroy {
  pageNo = 1;
  initGlList: any;
  changedColumns: any;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'initGl-list-table';
  defaultStorage = 'initGl-list-default-selected';
  defaultSelected: any[] = [
    { field: 'DocNo', header: 'serial' },
    { field: 'BranchName', header: 'BranchName' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'DocName', header: 'DocName' },
    { field: 'CrAmount', header: 'CrAmount' },
    { field: 'DrAmount', header: 'DrAmount' },
  ];

  modal = inject(NgbModal);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(CustomTableService);
  spinner = inject(NgxSpinnerService);
  translate = inject(TranslateService);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.initGlList),
        tap((res) => {
          if (res.IsSuccess) {
            this.setData(res.Obj);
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
        this.initGlList?.length
          ? this.initGlList[0]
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

  setData(res: any): void {
    this.initGlList = res.TreasuryTransactions;
    this.pagination = {
      PageSize: PAGE_SIZE,
      TotalCount: res.TotalCount,
    };
  }

  page(ev: any) {
    this.pageNo = ev;
    this.getInitGlList();
  }

  getInitGlList(): void {
    this.spinner.show();
    let params = {
      pageNumber: this.pageNo,
      pageSize: this.pagination.PageSize,
    };
    firstValueFrom(
      this.dataService
        .get(`${initGlApi}/GetPagedGeneralLedgerList`, { params })
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              this.setData(res.Obj);
              await this.initTable();
            }
          })
        )
    );
  }

  delete(item: any) {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteInitGl',
      description: 'areYouSureToDelete',
      name: `${this.translate.instant('restrictionNumber')} ${item.DocNo} `,
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(`${initGlApi}/DeleteInitGl?id=${item.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getInitGlList();
                }
              })
            )
        );
      }
    });
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
