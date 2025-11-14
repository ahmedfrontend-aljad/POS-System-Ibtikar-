import { CommonModule } from '@angular/common';
import {
  Component,
  inject,
  Input,
  OnInit,
  QueryList,
  ViewChildren,
} from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
} from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { generalLookupsApi } from '@constants/api.constant';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { HelpersService } from '@services/helpers.service';
import { TableModule } from 'primeng/table';

@Component({
  selector: 'app-other-discounts-popup',
  templateUrl: './other-discounts-popup.component.html',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TableModule,
    TranslateModule,
    EbtikarSelectComponent,
    EbtikarInputComponent,
    SubmitButtonComponent,
    CommonModule,
  ],
})
export class otherDiscountsPopupComponent implements OnInit {
  @Input() form: FormGroup;

  @ViewChildren(EbtikarSelectComponent)
  selects!: QueryList<EbtikarSelectComponent>;
  @ViewChildren(EbtikarInputComponent)
  calendars!: QueryList<EbtikarInputComponent>;

  customAccounts: any[] = [];
  accountsApi = `${generalLookupsApi}/GetAccountsByTrim`;
  columns = [
    {
      field: 'nameAr',
      header: 'statementName',
    },
    {
      field: 'accTreeId',
      header: 'account',
    },

    {
      field: 'discVal',
      header: 'discountValue',
    },
    {
      field: 'notes',
      header: 'notes',
    },
  ];

  fb = inject(FormBuilder);
  modal = inject(NgbActiveModal);
  helpers = inject(HelpersService);

  ngOnInit() {
    this.customAccounts = [];
    if (this.otherDiscountsArray.value.length) {
      this.otherDiscountsArray.value.forEach((line: any, i: number) => {
        this.customAccounts[i] = [
          {
            Id: line?.accTreeId,
            NameAr: line?.accTreeeName,
          },
        ];
      });
    }
  }

  get otherDiscountsArray(): FormArray {
    return this.form.get('saleInvoiceDiscountDtos')! as FormArray;
  }

  otherDiscount(value?: any): FormGroup {
    let id;
    let nameAr;
    let nameEn;
    let branchId;
    let accTreeId;
    let accTreeeName;
    let accTreeCode;
    let discVal = 0;
    let discRatio;
    let saleInvoiceId;
    let notes;

    if (value) {
      id = value?.id;
      nameAr = value?.nameAr;
      nameEn = value?.nameEn;
      branchId = value?.branchId;
      accTreeId = value?.accTreeId;
      accTreeeName = value?.AccTreeeName;
      accTreeCode = value?.accTreeCode;
      discVal = value?.discVal;
      discRatio = value?.discRatio;
      saleInvoiceId = value?.saleInvoiceId;
      notes = value?.notes;
    }
    return this.fb.group({
      id: [id],
      nameAr: [nameAr],
      nameEn: [nameEn],
      branchId: [branchId],
      accTreeId: [accTreeId],
      accTreeeName: [accTreeeName],
      accTreeCode: [accTreeCode],
      discVal: [discVal],
      discRatio: [discRatio],
      saleInvoiceId: [saleInvoiceId],
      notes: [notes],
    });
  }

  addOtherDiscount(value?: any): void {
    if (value) {
      this.otherDiscountsArray.push(this.otherDiscount(value));
      return;
    }
    this.otherDiscountsArray.push(this.otherDiscount());
  }

  remove(i: number): void {
    this.otherDiscountsArray.removeAt(i);
  }

  selectAccTree(ev: any, i: any): void {
    let form = this.otherDiscountsArray.controls[i];
    form.patchValue({ accTreeeName: ev?.NameAr, accTreeCode: ev?.AccCode });
  }

  submit(): void {
    let emptyLineIndex = this.otherDiscountsArray.controls
      .map((control) => control.value)
      .findIndex((item: any) => !item['accTreeId'] || !item['nameAr']);
    if (emptyLineIndex >= 0) {
      this.remove(emptyLineIndex);
    }
    let saleInvoiceDiscountDtos = this.otherDiscountsArray.controls
      .map((control) => control.value)
      .filter((item: any) => item['accTreeId'] || item['nameAr']);

    let otherDisc = saleInvoiceDiscountDtos
      ?.map((el: any) => el.discVal)
      ?.reduce((acc: any, curr: any) => acc + curr, 0);

    this.form.patchValue({
      otherDisc: otherDisc,
      totalInvoiceAfterVatIncluded:
        this.form.get('totalInvoiceAfterVat')!.value - otherDisc,
    });
    this.modal.close(true);
  }
}
