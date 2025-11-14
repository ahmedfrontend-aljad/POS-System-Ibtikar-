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
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgxSpinnerService } from 'ngx-spinner';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { firstValueFrom, Subscription, tap } from 'rxjs';

@Component({
  selector: 'app-purchase-return-restrictions',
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
  templateUrl: './purchase-return-restrictions.component.html',
})
export class PurchaseReturnRestrictionsComponent implements OnInit {
  @Input() restrictionsDetails: any;
  changedColumns: any;
  subs: Subscription[] = [];
  allColumns: any[] = [];
  _selectedColumns: any[] = [];
  totalCredit = new FormControl(0);
  totalDebt = new FormControl(0);
  tableStorage = 'purchase-return-restrictions-list-table';
  defaultStorage = 'purchase-return-restrictions-default-selected';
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
    console.log(this.restrictionsDetails);

    this.totalDebt.setValue(this.restrictionsDetails?.DrAmount);
    this.totalCredit.setValue(this.restrictionsDetails?.CrAmount);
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
      this.restrictionsDetails?.length
        ? this.restrictionsDetails[0]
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
    let data = this.restrictionsDetails?.GlDetails.map((obj: any) => {
      let newObj: any = {
        DocNo: obj.DocNo,
        AccTreeName: obj.AccTreeName,
        AccTreeCode: obj.AccTreeCode,
        CrAmount: obj.Credit,
        DrAmount: obj.Debit,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
    this.helpers.exportToExcel(data, 'سندات الصرف');
  }

  printPdf(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/GLReport/PrintGL?id=${this.restrictionsDetails.Id}`,
          null
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.helpers.getPdfFromBase64(
                res.Obj.LayoutData,
                res.Obj.DisplayName
              );
              this.spinner.hide();
            }
          })
        )
    );
  }
}
