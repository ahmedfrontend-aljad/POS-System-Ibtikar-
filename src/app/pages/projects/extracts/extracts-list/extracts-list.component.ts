import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { apiUrl } from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { Toast } from '@enums/toast.enum';
import { IPagination } from '@models/IPagination.model';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { TableService } from '@services/table.service';
import { ToastService } from '@services/toast-service';
import { NgxSpinnerService } from 'ngx-spinner';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { Subscription, firstValueFrom, map, tap } from 'rxjs';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { FormatValuePipe } from '@pipes/format-value.pipe';

@Component({
  standalone: true,
  imports: [
    TableModule,
    ButtonModule,
    FormsModule,
    RouterModule,
    TranslateModule,
    MultiSelectModule,
    FormatValuePipe,
    CommonModule,
    NgbPaginationModule,
  ],
  selector: 'app-extracts-list',
  templateUrl: './extracts-list.component.html',
})
export class ExtractsListComponent implements OnInit {
  changedColumns: any;
  extractsList: any;
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  pagination: IPagination;
  pageNo = 1;
  pageSize = PAGE_SIZE;
  tableStorage = 'extracts-list-table';
  defaultStorage = 'extracts-list-default-selected';
  defaultSelected: any[] = [
    { field: 'NameAr', header: 'NameAr' },
    { field: 'CreatedDate', header: 'CreatedDate' },
    { field: 'clientName', header: 'clientName' },
    { field: 'totalNet', header: 'net' },
  ];

  route = inject(ActivatedRoute);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);
  modal = inject(NgbModal);
  toast = inject(ToastService);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.extracts),
        tap((res) => {
          if (res.IsSuccess) {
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
      this.extractsList?.length
        ? this.extractsList[0]
        : ['NameAr', 'CreatedDate', 'clientName', 'totalNet'],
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
    this.getExtracts();
  }

  getExtracts(): void {
    this.spinner.show();
    let params = {
      pageNumber: this.pageNo,
      pageSize: this.pageSize,
    };
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_ExtractService/GetPagedExtractList`, {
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
    this.extractsList = res.Obj.list;
    this.pagination = {
      TotalCount: res.Obj.totalCount,
    };
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteExtract',
      description: `areYouSureToDelete`,
      name: `${this.translate.instant('Extract')}`,
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(`${apiUrl}/XtraAndPos_ExtractService/DeleteExtract`, {
              params: { id: item.Id },
            })
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getExtracts();
                }
              })
            )
        );
      }
    });
  }
}
