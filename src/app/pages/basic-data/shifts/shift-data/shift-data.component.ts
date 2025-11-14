import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { shiftsApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbActiveOffcanvas, NgbNavModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { ToastService } from '@services/toast-service';
import { firstValueFrom, tap } from 'rxjs';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { NgxSpinnerService } from 'ngx-spinner';

@Component({
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslateModule,
    NgbNavModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    SubmitButtonComponent,
    CommonModule,
  ],
  selector: 'app-shift-data',
  templateUrl: './shift-data.component.html',
})
export class ShiftDataComponent implements OnInit {
  shiftDataForm!: FormGroup;
  shift: any;
  shiftInit: any;

  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  activeDrawer = inject(NgbActiveOffcanvas);
  toast = inject(ToastService);
  spinner = inject(NgxSpinnerService);

  ngOnInit() {
    this.checkIfUserShiftOpened();
    this.getShiftInit();
    this.initForm();
  }

  checkIfUserShiftOpened(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${shiftsApi}/CheckShiftStatues`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.shift = res?.Obj;
            this.spinner.hide();
            this.initForm();
          }
        })
      )
    );
  }

  getShiftInit(): void {
    firstValueFrom(
      this.dataService.get(`${shiftsApi}/ShiftInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.shiftInit = res.Obj;
          }
        })
      )
    );
  }

  initForm() {
    let treasuryId;
    let startCash = 0;
    let totalCashAmount = 0;
    let totalVisaAmount = 0;
    let totalDebtAmount = 0;
    let totalCashAmountOut = 0;
    let totalDebtAmountOut = 0;
    let totalTreasuryInAmount = 0;
    if (this.shift?.IsOpen) {
      startCash = this.shift?.StartCash;
      totalCashAmount = this.shift?.TotalCashAmount;
      totalVisaAmount = this.shift?.TotalVisaAmount;
      totalDebtAmount = this.shift?.TotalDebtAmount;
      totalCashAmountOut = this.shift?.TotalCashAmountOut;
      totalDebtAmountOut = this.shift?.TotalDebtAmountOut;
      totalTreasuryInAmount = this.shift?.TotalTreasuryInAmount;
    }
    this.shiftDataForm = this.fb.group({
      treasuryId: [treasuryId, [Validators.required]],
      startCash: [startCash],
      totalCashAmount: [totalCashAmount],
      totalVisaAmount: [totalVisaAmount],
      totalDebtAmount: [totalDebtAmount],
      totalCashAmountOut: [totalCashAmountOut],
      totalDebtAmountOut: [totalDebtAmountOut],
      totalTreasuryInAmount: [totalTreasuryInAmount],
    });
  }

  submit(): void {
    this.spinner.show();
    let formValue = {
      ...this.shiftDataForm.value,
      treasuryId: this.shiftDataForm.value.treasuryId,
      startCash: this.shiftDataForm.value.startCash,
    };
    if (this.shift?.IsOpen) {
      firstValueFrom(
        this.dataService
          .get(`${shiftsApi}/CloseShift?id=${this.shift.Id}`)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.spinner.hide();
                this.activeDrawer.close(true);
                this.toast.show(Toast.shiftClosed, {
                  classname: Toast.success,
                });
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService.post(`${shiftsApi}/CreateShift`, formValue).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.spinner.hide();
            this.activeDrawer.close(true);
            this.toast.show(Toast.shiftOpened, {
              classname: Toast.success,
            });
          }
        })
      )
    );
  }
}
