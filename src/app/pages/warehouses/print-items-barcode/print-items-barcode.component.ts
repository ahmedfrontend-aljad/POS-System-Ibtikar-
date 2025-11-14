import {
  tap,
  Subscription,
  debounceTime,
  firstValueFrom,
  distinctUntilChanged,
} from 'rxjs';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  FormControl,
  ReactiveFormsModule,
} from '@angular/forms';
import { MenuModule } from 'primeng/menu';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { apiUrl } from '@constants/api.constant';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { TableService } from '@services/table.service';
import { MultiSelectModule } from 'primeng/multiselect';
import { IPagination } from '@models/IPagination.model';
import { PAGE_SIZE } from '@constants/general.constant';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { EbtikarFilterDropdownComponent } from '@components/ebtikar-filter-dropdown/ebtikar-filter-dropdown.component';

@Component({
  standalone: true,
  imports: [
    MenuModule,
    FormsModule,
    TableModule,
    ButtonModule,
    CommonModule,
    FormatValuePipe,
    TranslateModule,
    InlineSVGModule,
    MultiSelectModule,
    ReactiveFormsModule,
    NgbPaginationModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
  ],
  selector: 'app-print-items-barcode',
  templateUrl: './print-items-barcode.component.html',
})
export class PrintItemsBarcodeComponent implements OnInit, OnDestroy {
  pageNo = 1;
  itemsGroups: any;
  changedColumns: any;
  filterForm: FormGroup;
  showClearFilters: any;
  itemsList: any[] = [];
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  searchControl = new FormControl();
  quantityControl = new FormControl(0);
  tableStorage = 'items-barcode-list-table';
  defaultStorage = 'items-barcode-list-default-selected';
  itemsByTermApi = `${apiUrl}/XtraAndPos_StorageReportsNew/SearchtItemsByTrim`;
  defaultSelected: any[] = [
    { field: 'Code', header: 'code' },
    { field: 'NameAr', header: 'NameAr' },
    { field: 'NameEn', header: 'NameEn' },
    { field: 'Notes', header: 'Notes' },
  ];

  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);

  async ngOnInit() {
    this.getItemsBarcodeInit();
    this.subs.push(
      this.searchControl.valueChanges
        .pipe(
          distinctUntilChanged(),
          debounceTime(500),
          tap(() => {
            this.pageNo = 1;
            this.getItemsList();
          })
        )
        .subscribe()
    );
    this.initForm();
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
      this.itemsList?.length
        ? this.itemsList[0]
        : ['Code', 'NameAr', 'NameEn', 'Notes'],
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

  getItemsBarcodeInit(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_StorageReportsNew/stotageReportInit`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.itemsGroups = res.Obj;
            }
          })
        )
    );
  }

  initForm(): void {
    let id;
    let groupid;
    this.filterForm = this.fb.group({
      id: [id],
      groupid: [groupid],
    });
  }

  applyFilter(): void {
    this.showClearFilters = true;
    this.getItemsList();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.showClearFilters = false;
    this.itemsList = [];
  }

  page(ev: any) {
    this.pageNo = ev;
    this.getItemsList();
  }

  getItemsList(): void {
    let params = {
      ...this.filterForm.value,
      pageNumber: this.pageNo,
      pageSize: PAGE_SIZE,
    };
    if (this.searchControl?.value) {
      params.searchTerm = this.searchControl.value;
    }
    this.helpers.cleanNullValues(params);
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPos_StorageReportsNew/GetPagedItems`, null, {
          params,
        })
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.setData(res.Obj);
              await this.InitTable();
            }
          })
        )
    );
  }

  setData(res: any): void {
    this.itemsList = res.PagedResult;
    this.pagination = {
      PageSize: PAGE_SIZE,
      TotalCount: res.TotalCount,
    };
  }

  printItemBarcode(id: number): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_StorageReportsNew/PrintItemBarcode?id=${id}`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.helpers.getPdfFromBase64(
                res.Obj.LayoutData,
                res.Obj.DisplayName
              );
            }
          })
        )
    );
  }

  printItemGroups(row: any, printCount: number): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPos_StorageReportsNew/PrintItemGroupsBarcode`, [
          {
            itemId: row.ItemId,
            quantity: printCount,
          },
        ])
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.helpers.getPdfFromBase64(
                res.Obj.LayoutData,
                res.Obj?.DisplayName
              );
            }
          })
        )
    );
  }

  resetPrintCount(): void {
    this.quantityControl.setValue(0);
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
