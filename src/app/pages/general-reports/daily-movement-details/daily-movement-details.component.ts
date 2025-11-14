import { CommonModule } from '@angular/common';
import { Component, inject, Input, OnInit } from '@angular/core';
import { FormControl, FormsModule } from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { apiUrl } from '@constants/api.constant';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { TableService } from '@services/table.service';
import { NgxSpinnerService } from 'ngx-spinner';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { firstValueFrom, Subscription, tap } from 'rxjs';

@Component({
  selector: 'app-daily-movement-details',
  standalone: true,
  imports: [
    TranslateModule,
    FormatValuePipe,
    EbtikarInputComponent,
    TableModule,
    MultiSelectModule,
    ButtonModule,
    CommonModule,
    FormsModule,
  ],
  templateUrl: './daily-movement-details.component.html',
})
export class DailyMovementDetailsComponent implements OnInit {
  @Input() id: number;

  changedColumns: any;
  subs: Subscription[] = [];
  allColumns: any[] = [];
  _selectedColumns: any[] = [];
  movementDetails: any;
  totalCredit = new FormControl(0);
  totalDebt = new FormControl(0);
  tableStorage = 'daily-movement-details-list-table';
  defaultStorage = 'daily-movement-details-default-selected';
  defaultSelected: any[] = [
    { field: 'DocNo', header: 'DocNo' },
    { field: 'AccTreeCode', header: 'AccTreeCode' },
    { field: 'AccTreeName', header: 'AccTreeName' },
    { field: 'Debit', header: 'DrAmount' },
    { field: 'Credit', header: 'CrAmount' },
  ];

  spinner = inject(NgxSpinnerService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  helpers = inject(HelpersService);
  activeDrawer = inject(NgbActiveOffcanvas);

  async ngOnInit() {
    this.getDetails();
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
      this.movementDetails?.length
        ? this.movementDetails[0]
        : ['DocNo', 'AccTreeCode', 'AccTreeName', 'CrAmount', 'DrAmount'],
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

  getDetails(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_AccountsReportNew/GetGlDetail?id=${this.id}`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              this.movementDetails = res.Obj;
              this.totalDebt.setValue(this.movementDetails?.DrAmount);
              this.totalCredit.setValue(this.movementDetails?.CrAmount);
            }
          })
        )
    );
  }
}
