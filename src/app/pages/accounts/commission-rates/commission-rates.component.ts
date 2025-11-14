import { Component, OnInit, inject } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { firstValueFrom, tap } from 'rxjs';
import { TranslateModule } from '@ngx-translate/core';
import { Toast } from '@enums/toast.enum';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { LoadingService } from '@services/loading.service';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { TableModule } from 'primeng/table';
import { apiUrl } from '@constants/api.constant';

@Component({
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslateModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    TableModule,
  ],
  selector: 'app-commission-rates',
  templateUrl: './commission-rates.component.html',
})
export class CommissionRatesComponent implements OnInit {
  commissionRates: any[] = [];
  commissionRateForm: FormGroup;

  commissionRateColumns = [
    { field: 'FromAmount', header: 'fromAmount' },
    { field: 'ToAmount', header: 'toAmount' },
    { field: 'Percentage', header: 'percentage' },
  ];

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    this.initForm();
    this.getCommissionRates();
  }

  initForm(): void {
    this.commissionRateForm = this.fb.group({
      id: [null],
      fromAmount: ['', [Validators.required, Validators.min(0)]],
      toAmount: ['', [Validators.required, Validators.min(0)]],
      percentage: ['', [Validators.required, Validators.min(0), Validators.max(100)]],
    });
  }

  getCommissionRates(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPOS_CommissionRates/GetCommissionRates`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.commissionRates = res.Obj.commissionRates;
            this.loadingService.stop();
          }
        })
      )
    );
  }

  async submitCommissionRate(): Promise<void> {
    this.loadingService.start();
    const formValue = this.commissionRateForm.value;
    const apiCall = formValue.id != null
      ? this.dataService.put(`${apiUrl}/XtraAndPOS_CommissionRates/UpdateCommissionRate?id=${formValue.id}`, formValue)
      : this.dataService.post(`${apiUrl}/XtraAndPOS_CommissionRates/SaveCommissionRate`, formValue);

    try {
      const res = await firstValueFrom(
        apiCall.pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.toast.show(formValue.id ? Toast.updated : Toast.added, { classname: Toast.success });
              this.commissionRateForm.reset();
              this.getCommissionRates();
            }
          })
        )
      );
    } catch (error) {
      console.error("API Error:", error);
      this.toast.show(Toast.error, { classname: Toast.error });
    } finally {
      this.loadingService.stop();
    }
  }

  editCommissionRate(rowData: any): void {
    this.commissionRateForm.patchValue({
      id: rowData.Id,
      fromAmount: rowData.FromAmount,
      toAmount: rowData.ToAmount,
      percentage: rowData.Percentage,
    });
  }

  deleteCommissionRate(rowData: any): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .delete(`${apiUrl}/XtraAndPOS_CommissionRates/DeleteCommissionRate?id=${rowData.Id}`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.deleted, { classname: Toast.success });
              this.getCommissionRates();
            }
          })
        )
    );
  }
}