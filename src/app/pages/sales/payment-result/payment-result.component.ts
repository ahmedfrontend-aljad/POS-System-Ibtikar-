import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NgxSpinnerService } from 'ngx-spinner';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { LoadingService } from '@services/loading.service';
import { firstValueFrom, tap } from 'rxjs';
import { apiUrl } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-payment-result',
  templateUrl: './payment-result.component.html',
  standalone: true,
  imports: [TranslateModule, CommonModule],
})
export class PaymentResultComponent implements OnInit {
  paymentStatus: any;
  orderId: string | null = null;
  invoiceId: number | null = null;
  errorMessage: any;
  isLoading: boolean = false;

  route = inject(ActivatedRoute);
  router = inject(Router);
  spinner = inject(NgxSpinnerService);
  toast = inject(ToastService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    this.isLoading = true;
    this.spinner.show();
    this.route.queryParams.subscribe((params) => {
      this.orderId = params['orderId'] || null;
      if (this.orderId) {
        this.fetchPaymentStatus(this.orderId);
      } else {
        this.isLoading = false;
        this.spinner.hide();
        this.errorMessage = this.translate.instant('payment.noOrderId');
        this.toast.show(this.errorMessage, { classname: Toast.error });
      }
    });
  }

  private fetchPaymentStatus(orderId: string): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_StoreInvoices/GetPaymentStatus/${orderId}`)
        .pipe(
          tap((response: any) => {
            this.isLoading = false;
            this.spinner.hide();
            if (response.IsSuccess) {
              this.paymentStatus = response.Obj.status; // e.g., "SUCCESS", "FAILED", "PENDING"
              this.invoiceId = response.Obj.id;
              this.orderId = response.Obj.geideaOrderId;
              const toastMessage = this.translate.instant(
                `payment.${this.paymentStatus.toLowerCase()}`
              );
              this.toast.show(toastMessage, {
                classname:
                  this.paymentStatus === 'SUCCESS'
                    ? Toast.success
                    : this.paymentStatus === 'FAILED'
                    ? Toast.error
                    : Toast.success,
              });
            } else {
              this.errorMessage =
                response.Message ||
                this.translate.instant('payment.statusFailed');
              this.toast.show(this.errorMessage, { classname: Toast.error });
            }
          }),
          tap({
            error: (error) => {
              this.isLoading = false;
              this.spinner.hide();
              this.errorMessage = this.translate.instant('payment.error');
              this.toast.show(this.errorMessage, { classname: Toast.error });
              console.error('Payment status error:', error);
            },
          })
        )
    );
  }

  retryPayment(): void {
    this.errorMessage = null;
    this.isLoading = true;
    this.spinner.show();
    this.router.navigate(['/pos']);
  }

  goToInvoices(): void {
    this.router.navigate(
      this.workWithRestaurants ? ['/restaurant/dashboard'] : ['/pos']
    );
  }

  get workWithRestaurants(): boolean {
    return (
      JSON.parse(localStorage.getItem('USER_PROFILE') || '{}')?.BranchSettings
        ?.WorkWithRestaurants || false
    );
  }
}
