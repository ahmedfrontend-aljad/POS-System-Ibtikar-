import { Component, inject, Input, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { notificationsTypesApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ToastService } from '@services/toast-service';
import { firstValueFrom, tap } from 'rxjs';

@Component({
  selector: 'app-add-notification-type',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslateModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
  ],
  templateUrl: './add-notification-type.component.html',
})
export class AddNotificationTypeComponent implements OnInit {
  @Input() notificationType: any;
  notificationTypeForm: FormGroup;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  activeDrawer = inject(NgbActiveOffcanvas);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    this.initForm();
  }

  initForm(): void {
    let notificationNameAr;
    let notificationNameEn;
    let notes;
    if (this.notificationType) {
      notificationNameAr = this.notificationType.NameAr;
      notificationNameEn = this.notificationType.NameEn;
      notes = this.notificationType.Notes;
    }
    this.notificationTypeForm = this.fb.group({
      notificationNameAr: [notificationNameAr, [Validators.required]],
      notificationNameEn: [notificationNameEn],
      notes: [notes],
    });
  }

  submit(): void {
    this.loadingService.start();
    if (this.notificationType) {
      firstValueFrom(
        this.dataService
          .put(
            `${notificationsTypesApi}/UpdateNotificationService?id=${this.notificationType.Id}`,
            this.notificationTypeForm.value
          )
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.activeDrawer.close(true);
                this.toast.show(Toast.updated, {
                  classname: Toast.success,
                });
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(
          `${notificationsTypesApi}/CreateNotificationService`,
          this.notificationTypeForm.value
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.activeDrawer.close(true);
              this.toast.show(Toast.added, {
                classname: Toast.success,
              });
            }
          })
        )
    );
  }
}
