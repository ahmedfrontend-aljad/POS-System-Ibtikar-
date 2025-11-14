import { Component, inject, Input, OnInit } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { apiUrl } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { NgxSpinnerService } from 'ngx-spinner';
import { firstValueFrom, tap } from 'rxjs';

@Component({
  selector: 'app-cheque-status-action',
  templateUrl: './cheque-status-action.component.html',
  standalone: true,
  imports: [ReactiveFormsModule, SubmitButtonComponent, TranslateModule],
})
export class ChequeStatusActionComponent implements OnInit {
  @Input() receivedCheque: any;
  modal = inject(NgbActiveModal);
  spinner = inject(NgxSpinnerService);
  dataService = inject(DataService);
  toast = inject(ToastService);
  router = inject(Router);

  collectedControl = new FormControl(false);
  returnedControl = new FormControl(false);

  ngOnInit(): void {}

  submit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .put(
          `${apiUrl}/XtraAndPos_ChequesInManagmentNew/PostChequeIn?id=${
            this.receivedCheque.Treasury.Id
          }&statues=${this.collectedControl.value ? 2 : 4}`,
          {}
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.modal.close(true);
              this.spinner.hide();
              this.toast.show(Toast.updated, { classname: Toast.success });
              this.router.navigateByUrl('/received-cheques');
            }
          })
        )
    );
  }
}
