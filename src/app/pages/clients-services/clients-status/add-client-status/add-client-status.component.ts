import { Component, inject, Input, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { clientStatusApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ToastService } from '@services/toast-service';
import { NgxSpinnerService } from 'ngx-spinner';
import { firstValueFrom, tap } from 'rxjs';

@Component({
  selector: 'app-add-client-status',
  templateUrl: './add-client-status.component.html',
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
  ],
})
export class AddClientStatusComponent implements OnInit {
  @Input() clientStatus: any;
  clientStatusForm: FormGroup;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  activeDrawer = inject(NgbActiveOffcanvas);
  loadingService = inject(LoadingService);
  spinner = inject(NgxSpinnerService);

  ngOnInit(): void {
    this.initForm();
    this.clientStatusInit();
  }

  clientStatusInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${clientStatusApi}/ClientStatuesInit`).pipe(
        tap((res) => {
          this.spinner.hide();
          if (res?.IsSuccess && !this.clientStatus) {
            this.clientStatusForm.patchValue({
              code: `${res.Obj.No}`,
              no: `${res.Obj.No}`,
            });
          }
        })
      )
    );
  }

  initForm(): void {
    let id;
    let nameAr;
    let nameEn;
    let branchId;
    let code;
    let notes;
    let no;
    if (this.clientStatus) {
      id = this.clientStatus.Id;
      code = this.clientStatus.Code;
      notes = this.clientStatus.Notes;
      nameAr = this.clientStatus.NameAr;
      nameEn = this.clientStatus.NameEn;
      branchId = this.clientStatus.BranchId;
      no = this.clientStatus.No;
    }
    this.clientStatusForm = this.fb.group({
      id: [id],
      code: [code],
      notes: [notes],
      nameEn: [nameEn],
      branchId: [branchId],
      no: [no],
      nameAr: [nameAr, [Validators.required]],
    });
  }

  submit(): void {
    this.loadingService.start();
    this.helpers.cleanNullValues(this.clientStatusForm.value);
    if (this.clientStatus) {
      firstValueFrom(
        this.dataService
          .put(
            `${clientStatusApi}/UpdateClientStatues`,
            this.clientStatusForm.value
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
          `${clientStatusApi}/CreateClientStatues`,
          this.clientStatusForm.value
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
