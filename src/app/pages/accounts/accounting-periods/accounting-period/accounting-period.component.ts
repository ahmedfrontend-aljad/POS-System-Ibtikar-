import { Component, OnInit, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { tap } from 'rxjs/operators';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgbOffcanvas, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { Toast } from '@enums/toast.enum';
import { apiUrl } from '@constants/api.constant';
import { AddAccountingPeriodComponent } from '../add-accounting-period/add-accounting-period.component';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    TranslateModule,
    InlineSVGModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    AddAccountingPeriodComponent,
    ConfirmModalComponent,
  ],
  selector: 'app-accounting-periods',
  templateUrl: './accounting-period.component.html',
})
export class AccountingPeriodsComponent implements OnInit {
  periods: any[] = [];
  apiUrl = `${apiUrl}/XtraAndPOS_AccountingPeriods`;

  dataService = inject(DataService);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  loadingService = inject(LoadingService);
  offcanvasService = inject(NgbOffcanvas);
  modalService = inject(NgbModal);
  translate = inject(TranslateService);

  ngOnInit(): void {
    this.getPeriods();
  }

  getPeriods(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${this.apiUrl}/GetAll`).pipe(
        tap((res) => {
          this.loadingService.stop();
          if (res?.IsSuccess) {
            this.periods = res.Obj.Periods;
          } else {
            this.toast.show(res?.Message || this.translate.instant('errorOccurred'), { classname: Toast.error });
          }
        })
      )
    );
  }

  openAddEditModal(period?: any): void {
    const offCanvasRef = this.offcanvasService.open(AddAccountingPeriodComponent, {
      position: this.translate.currentLang === 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
    offCanvasRef.componentInstance.period = period;
    offCanvasRef.result.then((result) => {
      if (result) this.getPeriods();
    });
  }

  showDeleteConfirm(period: any): void {
    const modalRef = this.modalService.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deletePeriod',
      description: 'areYouSureToDelete',
      name: period.NameAr,
    };
    modalRef.result.then((res) => {
      if (res) {
        this.loadingService.start();
        firstValueFrom(
          this.dataService.delete(`${this.apiUrl}/Delete?id=${period.Id}`).pipe(
            tap((res) => {
              this.loadingService.stop();
              if (res?.IsSuccess) {
                this.toast.show(res.Message || this.translate.instant('deletedSuccessfully'), { classname: Toast.success });
                this.getPeriods();
              } else {
                this.toast.show(res?.Message || this.translate.instant('errorOccurred'), { classname: Toast.error });
              }
            })
          )
        );
      }
    });
  }
}