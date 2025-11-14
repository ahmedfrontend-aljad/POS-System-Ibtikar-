import { Subscription } from 'rxjs';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { NgxSpinnerService } from 'ngx-spinner';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { TableService } from '@services/table.service';
import { MultiSelectModule } from 'primeng/multiselect';
import { FormControl, FormsModule } from '@angular/forms';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { HelpersService } from '@services/helpers.service';
import { NgbActiveOffcanvas, NgbNavModule } from '@ng-bootstrap/ng-bootstrap';
import { Component, inject, Input, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';

@Component({
  selector: 'app-received-cheques-gl',
  standalone: true,
  imports: [
    FormsModule,
    TableModule,
    ButtonModule,
    CommonModule,
    InlineSVGModule,
    FormatValuePipe,
    TranslateModule,
    MultiSelectModule,
    EbtikarInputComponent,
    NgbNavModule,
    CommonModule,
  ],
  templateUrl: './received-cheques-gl.component.html',
})
export class ReceivedChequesGlComponent implements OnInit {
  @Input() gl: any;
  changedColumns: any;
  subs: Subscription[] = [];
  allColumns: any[] = [];
  _selectedColumns: any[] = [];
  totalCredit = new FormControl(0);
  totalDebt = new FormControl(0);
  tableStorage = 'received-cheques-gl-list-table';
  defaultStorage = 'received-cheques-gl-default-selected';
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
    this.getGlInfo(this.gl[0]);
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
      this.gl?.length
        ? this.gl[0].GlDetails[0]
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

  export(): void {
    let data = this.gl?.GlDetails.map((obj: any) => {
      let newObj: any = {
        DocNo: obj.DocNo,
        AccTreeName: obj.AccTreeName,
        AccTreeCode: obj.AccTreeCode,
        CrAmount: obj.Credit,
        DrAmount: obj.Debit,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(data, 'شيكات القبض');
  }

  getGlInfo(gl: any) {
    this.totalDebt.setValue(gl?.DrAmount);
    this.totalCredit.setValue(gl?.CrAmount);
  }
}
