import {
  NgbModal,
  NgbOffcanvas,
  NgbPaginationModule,
} from '@ng-bootstrap/ng-bootstrap';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { NgxSpinnerService } from 'ngx-spinner';
import { apiUrl } from '@constants/api.constant';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { MultiSelectModule } from 'primeng/multiselect';
import { IPagination } from '@models/IPagination.model';
import { HelpersService } from '@services/helpers.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { CustomTableService } from '@services/custom-table.service';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { Toast } from '@enums/toast.enum';

@Component({
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    ButtonModule,
    RouterModule,
    CommonModule,
    FormatValuePipe,
    InlineSVGModule,
    TranslateModule,
    MultiSelectModule,
    NgbPaginationModule,
    ReactiveFormsModule,
  ],
  selector: 'app-rent-units-list',
  templateUrl: './rent-units-list.component.html',
})
export class RentUnitsListComponent implements OnInit, OnDestroy {
  rentUnits: any[];
  changedColumns: any;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'rent-units-list-table';
  defaultStorage = 'rent-units-list-default-selected';
  defaultSelected: any[] = [
    { field: 'DocNo', header: 'salesInvoices.DocNo' },
    { field: 'RentFromDate', header: 'fromDate' },
    { field: 'RentToDate', header: 'toDate' },
    { field: 'TotalDisc', header: 'TotalDisc' },
    { field: 'TotalInvoice', header: 'TotalInvoice' },
    { field: 'TotalInvoiceVatAmount', header: 'TotalInvoiceVatAmount' },
    { field: 'TotalInvoiceAfterVat', header: 'TotalInvoiceAfterVat' },
  ];

  modal = inject(NgbModal);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  router = inject(Router);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);
  translate = inject(TranslateService);
  offcanvasService = inject(NgbOffcanvas);
  tableService = inject(CustomTableService);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.rentUnits),
        tap((res) => {
          if (res.IsSuccess) {
            if (res?.IsSuccess) {
              this.setData(res.Obj);
            }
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
        this.rentUnits[0] || this.defaultSelected.map((col) => col.field),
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

  getRentUnits(): void {
    this.spinner.show();
    let params: any = {
      pageNumber: this.pagination.PageNumber,
      pageSize: this.pagination.PageSize,
    };
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPOS_RentUnit/GetPagedRentUnites`, {
          params,
        })
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              this.spinner.hide();
              this.setData(res.Obj);
            }
          })
        )
    );
  }

  async setData(res: any) {
    this.rentUnits = res.RentUnits;
    this.pagination = {
      PageNumber: res.PageNumber,
      PageSize: res.PageSize,
      TotalCount: res.TotalRecords,
    };
    await this.InitTable();
  }

  page(ev: any): void {
    this.pagination.PageNumber = ev;
    this.getRentUnits();
  }

  delete(unit: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteUnit',
      description: 'areYouSureToDelete',
      name: `${unit.DocNo}`,
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(
              `${apiUrl}/XtraAndPOS_RentUnit/DeleteRentUnite?id=${unit.Id}`
            )
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getRentUnits();
                }
              })
            )
        );
      }
    });
  }

  printPdf(): void {
    this.spinner.show();

    this.spinner.hide();

    // this.spinner.show();
    // firstValueFrom(
    //   this.dataService
    //     .post(`${apiUrl}/ExtraAndPOS_TrailBalance/PrintIncomeListData`, null)
    //     .pipe(
    //       tap((res) => {
    //         if (res?.IsSuccess) {
    //           this.spinner.hide();
    //           this.helpers.getPdfFromBase64(
    //             res.Obj.LayoutData,
    //             res.Obj?.DisplayName
    //           );
    //         }
    //       })
    //     )
    // );
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe);
  }
}
