import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { HelpersService } from '@services/helpers.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { Component, inject, Input, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { Subscription } from 'rxjs';
import { TableService } from '@services/table.service';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { Movement_Sources } from '@constants/general.constant';
import { RouterModule } from '@angular/router';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    FormatValuePipe,
    TableModule,
    ButtonModule,
    MultiSelectModule,
    FormsModule,
    RouterModule,
  ],
  selector: 'app-shift-details',
  templateUrl: './shift-details.component.html',
})
export class ShiftDetailsComponent implements OnInit {
  @Input() shift: any;
  shiftDetailsForm: FormGroup;
  changedColumns: any;
  subs: Subscription[] = [];
  allColumns: any[] = [];
  _selectedColumns: any[] = [];
  movementSources = Movement_Sources;
  tableStorage = 'shift-details-table';
  defaultStorage = 'shift-details-default-selected';
  defaultSelected: any[] = [
    { field: 'DocName', header: 'DocName' },
    { field: 'CreatedDate', header: 'CreatedDate' },
    { field: 'CashAmount', header: 'cash' },
    { field: 'VisaAmount', header: 'visa' },
    { field: 'DebtAmount', header: 'debt' },
    { field: 'TreasuryInAmount', header: 'totalTreasuryInAmount' },
  ];

  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  modal = inject(NgbActiveModal);
  tableService = inject(TableService);
  translate = inject(TranslateService);

  async ngOnInit() {
    this.initForm();
    await this.InitTable();
  }

  initForm() {
    let startCash = this.shift?.StartCash;
    let durationCash = this.shift?.DurationCash;
    let endCash = this.shift?.EndCash;
    let totalCashAmount = this.shift?.TotalCashAmount;
    let totalVisaAmount = this.shift?.TotalVisaAmount;
    let totalDebtAmount = this.shift?.TotalDebtAmount;
    let totalCashAmountOut = this.shift?.TotalCashAmountOut;
    let totalDebtAmountOut = this.shift?.TotalDebtAmountOut;
    let totalTreasuryInAmount = this.shift?.TotalTreasuryInAmount;
    this.shiftDetailsForm = this.fb.group({
      startCash: [startCash],
      durationCash: [durationCash],
      endCash: [endCash],
      totalCashAmount: [totalCashAmount],
      totalVisaAmount: [totalVisaAmount],
      totalDebtAmount: [totalDebtAmount],
      totalCashAmountOut: [totalCashAmountOut],
      totalDebtAmountOut: [totalDebtAmountOut],
      totalTreasuryInAmount: [totalTreasuryInAmount],
    });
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
      this.shift?.shiftDetails?.length
        ? this.shift?.shiftDetails[0]
        : this.defaultSelected.map((col) => col.field),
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

  getDocTypeName(value: number): any {
    return this.movementSources.find((el) => el.value == value)?.name;
  }

  getRoute(docType: number): any {
    return this.movementSources.find((doc) => doc.value == docType)?.route;
  }
}
