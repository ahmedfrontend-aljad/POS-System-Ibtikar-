import { Subscription } from 'rxjs';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { NgxSpinnerService } from 'ngx-spinner';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { MultiSelectModule } from 'primeng/multiselect';
import { CommonModule, DatePipe } from '@angular/common';
import { FormControl, FormsModule } from '@angular/forms';
import { HelpersService } from '@services/helpers.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { Component, inject, Input, OnInit } from '@angular/core';
import { CustomTableService } from '@services/custom-table.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NgbActiveOffcanvas, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { RentGlDetailsComponent } from '../rent-gl-details/rent-gl-details.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';

@Component({
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    ButtonModule,
    CommonModule,
    TranslateModule,
    FormatValuePipe,
    InlineSVGModule,
    MultiSelectModule,
    EbtikarInputComponent,
  ],
  providers: [DatePipe],
  selector: 'app-rent-gl-list',
  templateUrl: './rent-gl-list.component.html',
})
export class RentglListListComponent implements OnInit {
  @Input() glList: any;
  @Input() glTotalCredit: any;
  @Input() glTotalDebt: any;
  changedColumns: any;
  subs: Subscription[] = [];
  allColumns: any[] = [];
  _selectedColumns: any[] = [];
  totalCredit = new FormControl(0);
  totalDebt = new FormControl(0);
  tableStorage = 'rent-details-glList-list-table';
  defaultStorage = 'rent-details-glList-default-selected';
  defaultSelected: any[] = [
    { field: 'DocNo', header: 'DocNo' },
    { field: 'DocDate', header: 'DocDate' },
    { field: 'DocName', header: 'DocName' },
    { field: 'DailyPrice', header: 'dayPrice' },
    { field: 'DaysCount', header: 'daysCount' },
    { field: 'FromDate', header: 'fromDate' },
    { field: 'ToDate', header: 'toDate' },
    { field: 'DrAmount', header: 'DrAmount' },
    { field: 'CrAmount', header: 'CrAmount' },
  ];

  modal = inject(NgbModal);
  datePipe = inject(DatePipe);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);
  translate = inject(TranslateService);
  tableService = inject(CustomTableService);
  activeDrawer = inject(NgbActiveOffcanvas);

  async ngOnInit() {
    console.log(this.glList);

    this.totalDebt.setValue(this.glTotalDebt);
    this.totalCredit.setValue(this.glTotalCredit);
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
        this.glList?.length
          ? this.glList[0]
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

  export(): void {
    let data = this.glList.map((obj: any) => {
      let newObj: any = {
        'salesInvoices.DocNo': obj.DocNo,
        BranchName: obj.BranchName,
        DocDate: this.datePipe.transform(obj.DocDate, 'dd/MM/yyyy')!,
        DocName: obj.DocName,
        DrAmount: obj.DrAmount,
        CrAmount: obj.CrAmount,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(data, 'العقارات');
  }

  openGlDetails(gl: any): void {
    const modalRef = this.modal.open(RentGlDetailsComponent, {
      scrollable: true,
      animation: true,
      size: 'lg',
    });
    modalRef.componentInstance.gl = gl;
  }
}
