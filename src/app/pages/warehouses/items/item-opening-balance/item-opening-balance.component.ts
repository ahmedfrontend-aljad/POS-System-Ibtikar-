import { Component, inject, Input, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { HelpersService } from '@services/helpers.service';

@Component({
  selector: 'app-item-opening-balance',
  templateUrl: './item-opening-balance.component.html',
  standalone: true,
  imports: [
    SubmitButtonComponent,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    TranslateModule,
  ],
})
export class ItemOpeningBalanceComponent implements OnInit {
  @Input() itemInit: any;
  modelForm: FormGroup;

  modal = inject(NgbActiveModal);
  fb = inject(FormBuilder);
  helpers = inject(HelpersService);

  ngOnInit(): void {
    console.log(this.itemInit);

    this.initForm();
  }

  changeStore(ev: any) {
    this.modelForm.patchValue({
      storeName: ev?.NameAr || '',
    });
  }

  initForm() {
    let storeId;
    let storeName;
    let qty;
    let docDate = new Date();
    let docNo = this.itemInit.StorageOpendocNo;
    this.modelForm = this.fb.group({
      storeId: [storeId, [Validators.required]],
      storeName: [storeName],
      docDate: [docDate],
      docNo: [docNo],
      qty: [qty],
    });
  }

  submit(): void {
    let formValue = {
      ...this.modelForm.value,
      docDate: this.helpers.formatDate(this.modelForm.value.docDate),
    };
    delete formValue.qty;
    this.modal.close({
      qty: this.modelForm.value.qty,
      storeOpenBalanceDto: formValue,
    });
  }
}
