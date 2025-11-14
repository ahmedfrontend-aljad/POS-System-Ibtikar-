import { CommonModule } from '@angular/common';
import { Component, inject, Input, OnInit } from '@angular/core';
import { FormControl, FormsModule } from '@angular/forms';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgxSpinnerService } from 'ngx-spinner';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { Subscription, tap } from 'rxjs';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { CustomTableService } from '@services/custom-table.service';

@Component({
  selector: 'app-gl-details',
  standalone: true,
  imports: [
    TranslateModule,
    EbtikarInputComponent,
    MultiSelectModule,
    FormsModule,
    TableModule,
    ButtonModule,
    CommonModule,
    InlineSVGModule,
    FormatValuePipe,
  ],
  templateUrl: './gl-details.component.html',
})
export class GlDetailsComponent implements OnInit {
  @Input() manualRestriction: any;
  changedColumns: any;
  subs: Subscription[] = [];
  allColumns: any[] = [];
  _selectedColumns: any[] = [];
  totalCredit = new FormControl(0);
  totalDebt = new FormControl(0);
  tableStorage = 'restrictions-details-list-table';
  defaultStorage = 'restrictions-details-default-selected';
  defaultSelected: any[] = [
    { field: 'DocNo', header: 'DocNo' },
    { field: 'AccTreeCode', header: 'AccTreeCode' },
    { field: 'AccTreeName', header: 'AccTreeName' },
    { field: 'Debit', header: 'DrAmount' },
    { field: 'Credit', header: 'CrAmount' },
  ];

  spinner = inject(NgxSpinnerService);
  dataService = inject(DataService);
  tableService = inject(CustomTableService);
  translate = inject(TranslateService);
  helpers = inject(HelpersService);
  activeDrawer = inject(NgbActiveOffcanvas);

  async ngOnInit() {
    this.totalDebt.setValue(this.manualRestriction?.DrAmount);
    this.totalCredit.setValue(this.manualRestriction?.CrAmount);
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
        this.manualRestriction?.length
          ? this.manualRestriction[0]
          : ['DocNo', 'AccTreeCode', 'AccTreeName', 'CrAmount', 'DrAmount'],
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
    let data = this.manualRestriction?.GlDetails.map((obj: any) => {
      let newObj: any = {
        DocNo: obj.DocNo,
        AccTreeName: obj.AccTreeName,
        AccTreeCode: obj.AccTreeCode,
        CrAmount: obj.Credit,
        DrAmount: obj.Debit,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(data, 'القيود اليومية');
  }
}
