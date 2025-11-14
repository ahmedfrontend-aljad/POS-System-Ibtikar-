import { Component, Input, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { HelpersService } from '@services/helpers.service';
import { firstValueFrom, tap } from 'rxjs';
import { DataService } from '@services/data.service';

import { ToastService } from '@services/toast-service';
import { LoadingService } from '@services/loading.service';
import { Toast } from '@enums/toast.enum';
import { apiUrl } from '@constants/api.constant';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { CommonModule } from '@angular/common';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { RouterModule } from '@angular/router';
@Component({
  selector: 'app-add-accounting-period',
  templateUrl: './add-accounting-period.component.html',
  standalone:true,
  imports: [
      CommonModule,
      RouterModule,
      TranslateModule,
      InlineSVGModule,
      ReactiveFormsModule,
      EbtikarInputComponent,
      SubmitButtonComponent,
      EbtikarSelectComponent,
    ],
})
export class AddAccountingPeriodComponent {
  @Input() period: any = null;
  periodForm: FormGroup;

  fb = inject(FormBuilder);
  translate = inject(TranslateService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  toast = inject(ToastService);
  loadingService = inject(LoadingService);
  activeOffcanvas = inject(NgbActiveOffcanvas);

  ngOnInit(): void {
    this.initForm();
    if (this.period) {
      this.periodForm.patchValue({
        Id: this.period.Id,
        NameAr: this.period.NameAr,
        StartDate: new Date(this.period.StartDate),
        EndDate: new Date(this.period.EndDate),
        IsClosed: this.period.IsClosed,
      });
    }
  }

  initForm(): void {
    this.periodForm = this.fb.group({
      Id: [null],
      NameAr: ['', Validators.required],
      StartDate: [null, Validators.required],
      EndDate: [null, Validators.required],
      IsClosed: [false],
    }, {
      validators: this.dateValidator
    });
  }

  dateValidator(form: FormGroup): { [key: string]: any } | null {
    const startDate = form.get('StartDate')?.value;
    const endDate = form.get('EndDate')?.value;
    if (startDate && endDate && new Date(startDate) >= new Date(endDate)) {
      return { invalidDateRange: true };
    }
    return null;
  }

  submit(): void {
    if (this.periodForm.invalid) {
      this.periodForm.markAllAsTouched();
      if (this.periodForm.errors?.invalidDateRange) {
        this.toast.show(this.translate.instant('invalidDateRange'), { classname: Toast.error });
      }
      return;
    }

    const formValue = {
      Id: this.periodForm.get('Id')?.value,
      NameAr: this.periodForm.get('NameAr')?.value,
      StartDate: this.helpers.formatDate(this.periodForm.get('StartDate')?.value),
      EndDate: this.helpers.formatDate(this.periodForm.get('EndDate')?.value),
      IsClosed: this.periodForm.get('IsClosed')?.value,
    };

    this.loadingService.start();
    const request = this.period ?
      this.dataService.put(`${apiUrl}/XtraAndPOS_AccountingPeriods/Update?id=${formValue.Id}`, formValue) :
      this.dataService.post(`${apiUrl}/XtraAndPOS_AccountingPeriods/Create`, formValue);

    firstValueFrom(
      request.pipe(
        tap((res) => {
          this.loadingService.stop();
          if (res?.IsSuccess) {
            this.toast.show(res.Message || this.translate.instant(this.period ? 'updatedSuccessfully' : 'createdSuccessfully'), { classname: Toast.success });
            this.activeOffcanvas.close(true);
          } else {
            this.toast.show(res?.Message || this.translate.instant('errorOccurred'), { classname: Toast.error });
          }
        })
      )
    );
  }

  cancel(): void {
    this.activeOffcanvas.dismiss();
  }
}