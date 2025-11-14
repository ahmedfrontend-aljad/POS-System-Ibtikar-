import { Component, inject, Input, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { shippingAgencyApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ToastService } from '@services/toast-service';
import { firstValueFrom, tap } from 'rxjs';

@Component({
  selector: 'app-add-shipping-agency',
  templateUrl: './add-shipping-agency.component.html',
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
  ],
})
export class AddShippingAgencyComponent implements OnInit {
  @Input() shippingAgency: any;
  portForm: FormGroup;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  activeDrawer = inject(NgbActiveOffcanvas);

  ngOnInit(): void {
    this.initForm();
  }

  initForm(): void {
    let id;
    let branchId;
    let code;
    let nameAr;
    let nameEn;
    let notes;
    if (this.shippingAgency) {
      id = this.shippingAgency.Id;
      branchId = this.shippingAgency.branchId;
      nameAr = this.shippingAgency.NameAr;
      nameEn = this.shippingAgency.NameEn;
      notes = this.shippingAgency.Notes;
      code = this.shippingAgency.Code;
    }
    this.portForm = this.fb.group({
      id: [id],
      branchId: [branchId],
      nameAr: [nameAr, [Validators.required]],
      code: [code],
      nameEn: [nameEn],
      notes: [notes],
    });
  }

  submit(): void {
    this.loadingService.start();
    this.helpers.cleanNullValues(this.portForm.value);
    if (this.shippingAgency) {
      firstValueFrom(
        this.dataService
          .put(
            `${shippingAgencyApi}/UpdateNavigationalAgency`,
            this.portForm.value
          )
          .pipe(
            tap((res: any) => {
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
        .post(`${shippingAgencyApi}/AddNavigationalAgency`, this.portForm.value)
        .pipe(
          tap((res: any) => {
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
