import { CommonModule } from '@angular/common';
import {
  Input,
  inject,
  OnInit,
  Component,
  QueryList,
  ViewChildren,
  AfterViewChecked,
  Output,
  EventEmitter,
  AfterViewInit,
} from '@angular/core';
import {
  FormArray,
  FormGroup,
  FormBuilder,
  ReactiveFormsModule,
} from '@angular/forms';
import { firstValueFrom, tap } from 'rxjs';
import { TableModule } from 'primeng/table';
import { DataService } from '@services/data.service';
import { TranslateModule } from '@ngx-translate/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { apiUrl, generalLookupsApi } from '@constants/api.constant';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { HelpersService } from '@services/helpers.service';

@Component({
  selector: 'app-purchases-costs',
  templateUrl: './purchases-costs.component.html',
  standalone: true,
  imports: [
    TableModule,
    CommonModule,
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
  ],
})
export class PurchasesCostsComponent implements OnInit, AfterViewChecked {
  @Input() purchasesInvoiceForm: FormGroup;
  @Output() emitTotalCost = new EventEmitter();
  @ViewChildren(EbtikarSelectComponent)
  selects!: QueryList<EbtikarSelectComponent>;
  @ViewChildren(EbtikarInputComponent)
  calendars!: QueryList<EbtikarInputComponent>;
  currencies: any[];
  columnToFocusUpdata: number | null = 0;
  accTreeAccountsData: any[] = [];
  reversAccTreeAccountsData: any[] = [];
  accountsApi = `${generalLookupsApi}/GetAccountsByTrim`;
  columns = [
    {
      field: 'accTreeId',
      header: 'account',
    },
    {
      field: 'reverseAccTreeId',
      header: 'reverseAccount',
    },
    {
      field: 'price',
      header: 'price',
    },
    // {
    //   field: 'isPriceScale',
    //   header: 'isPriceScale',
    // },
    {
      field: 'curancyId',
      header: 'currency',
    },

    {
      field: 'effecentPrice',
      header: 'equivalent',
    },
  ];

  fb = inject(FormBuilder);
  modal = inject(NgbActiveModal);
  dataService = inject(DataService);
  helpers = inject(HelpersService);

  ngOnInit(): void {
    this.getCurrencies();
    if (this.purchasesInvoiceForm.get('buyInvoiceCostsDto')!.value.length) {
      this.getBuyInvoiceCostsLines().forEach((line, i) => {
        this.accTreeAccountsData[i] = [
          {
            Id: line.accTreeId,
            NameAr: line?.accTreeName,
          },
        ];
        this.reversAccTreeAccountsData[i] = [
          {
            Id: line.reverseAccTreeId,
            NameAr: line?.reverseAccTreeName,
          },
        ];
      });
    }
    if (!this.checkHasEmptyLine()) {
      this.addNewLine();
    }
  }

  getBuyInvoiceCostsLines(): any[] {
    return this.purchasesInvoiceForm
      .get('buyInvoiceCostsDto')!
      .value.filter((item: any) => item['accTreeId']);
  }

  ngAfterViewChecked(): void {
    if (this.columnToFocusUpdata !== null) {
      const colIndex: number = this.columnToFocusUpdata;
      setTimeout(() => {
        this.helpers.focusCellInTable(colIndex, 'purchaseCostsTable');
        this.columnToFocusUpdata = null;
      }, 0);
    }
  }

  get purchasesCostsArray(): FormArray {
    return this.purchasesInvoiceForm.get('buyInvoiceCostsDto')! as FormArray;
  }

  addNewLine(value?: any): void {
    if (value) {
      this.purchasesCostsArray.push(this.newLine(value));
      return;
    }
    this.purchasesCostsArray.push(this.newLine());
  }

  newLine(value?: any): FormGroup {
    let buyInvoiceId;
    let buyInvoiceName;
    let accTreeId;
    let curancyId;
    let effecentPrice;
    let accTreeName;
    let reverseAccTreeId;
    let reverseAccTreeName;
    let price;
    let isPriceScale = false;
    let isVatScale;
    let costsVatPercent;

    if (value) {
      buyInvoiceId = value?.BuyInvoiceId || value?.buyInvoiceId || null;
      buyInvoiceName = value?.BuyInvoiceName || value?.buyInvoiceName;
      accTreeId = value?.AccTreeId || value?.accTreeId || null;
      curancyId = value?.curancyId || value?.CurancyId || null;
      effecentPrice = value?.EffecentPrice || value?.effecentPrice || null;
      accTreeName = value?.AccTreeName || value?.accTreeName || null;
      reverseAccTreeId =
        value?.ReverseAccTreeId || value?.reverseAccTreeId || null;
      reverseAccTreeName =
        value?.ReverseAccTreeName || value?.reverseAccTreeName || null;
      price = value?.Price || value?.price || null;
      isPriceScale = value?.IsPriceScale || value?.isPriceScale || null;
      isVatScale = value?.IsVatScale || value?.isVatScale || null;
      costsVatPercent = value?.CostsVatPercent || value?.costsVatPercent || 0;
    }

    return this.fb.group({
      buyInvoiceId: [buyInvoiceId],
      buyInvoiceName: [buyInvoiceName],
      accTreeId: [accTreeId],
      curancyId: [curancyId],
      effecentPrice: [effecentPrice],
      accTreeName: [accTreeName],
      reverseAccTreeId: [reverseAccTreeId],
      reverseAccTreeName: [reverseAccTreeName],
      price: [price],
      isPriceScale: [isPriceScale],
      isVatScale: [isVatScale],
      costsVatPercent: [costsVatPercent],
    });
  }

  remove(i: number): void {
    this.purchasesCostsArray.removeAt(i);
  }

  getCurrencies(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPOS_HREmployee/GetCurrencyForDropDown`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.currencies = res.Obj.Currencies;
            }
          })
        )
    );
  }

  checkHasEmptyLine(): boolean {
    return this.purchasesCostsArray.controls.some(
      (control) => !control.value['accTreeId']
    );
  }

  selectAccTree(ev: any, i: number, ci: number): void {
    let form = this.purchasesCostsArray.controls[i];
    form.patchValue({ accTreeName: ev?.NameAr });
    this.addRowIfLast(i, ci);
  }

  selectReverseAccTree(ev: any, i: number, ci: number): void {
    let form = this.purchasesCostsArray.controls[i];
    form.patchValue({ reverseAccTreeName: ev?.NameAr });

    this.addRowIfLast(i, ci - 1);
  }

  addRowIfLast(rowIndex: number, columnIndex: number): void {
    if (rowIndex === this.purchasesCostsArray.length - 1) {
      this.addNewLine();
    }
    this.columnToFocusUpdata = columnIndex;
  }

  changeCurrency(ev: any, i: number): void {
    let form = this.purchasesCostsArray.controls[i];
  }

  changeInPrice(ev: any, i: number): void {
    let form = this.purchasesCostsArray.controls[i];
    form.patchValue({ effecentPrice: ev?.value || null });
  }

  changePriceScales(ev: any): void {
    this.purchasesCostsArray.controls.forEach((control) =>
      control.patchValue({
        isPriceScale: ev.target.checked,
      })
    );
  }
}
