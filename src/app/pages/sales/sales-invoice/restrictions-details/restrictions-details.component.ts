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
import { firstValueFrom, Subscription, tap } from 'rxjs';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { CustomTableService } from '@services/custom-table.service';
import { apiUrl } from '@constants/api.constant';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { Toast } from '@enums/toast.enum';
import { ToastService } from '@services/toast-service';

@Component({
  selector: 'app-restrictions-details',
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
    SubmitButtonComponent,
  ],
  templateUrl: './restrictions-details.component.html',
})
export class RestrictionsDetailsComponent implements OnInit {
  @Input() restrictionsDetails: any;
  @Input() saleInvoiceId: number;
  @Input() saleInvoice: any;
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
  toast = inject(ToastService);

  async ngOnInit() {
    this.totalDebt.setValue(this.restrictionsDetails?.DrAmount);
    this.totalCredit.setValue(this.restrictionsDetails?.CrAmount);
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
        this.restrictionsDetails?.length
          ? this.restrictionsDetails[0]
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
    this.helpers.exportToExcel(data, 'المبيعات');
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

  editGl(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .put(
          `${apiUrl}/SaleInvoiceServiceNew/UpdateSaleInvoiceGl?id=${this.saleInvoiceId}`,
          { ...this.saleInvoice }
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              this.restrictionsDetails = res.Obj;
              this.totalDebt.setValue(this.restrictionsDetails?.DrAmount);
              this.totalCredit.setValue(this.restrictionsDetails?.CrAmount);
              this.toast.show(Toast.updated, { classname: Toast.success });
            }
          })
        )
    );
  }
}
