import { Component, Input, OnInit, inject } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { pricingPolicyApi } from '@constants/api.constant';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { ToastService } from '@services/toast-service';
import { NgxSpinnerService } from 'ngx-spinner';
import { firstValueFrom, tap } from 'rxjs';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { Toast } from '@enums/toast.enum';
import { LoadingService } from '@services/loading.service';

@Component({
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslateModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
  ],
  selector: 'app-add-new-pricing-policy',
  templateUrl: './add-new-pricing-policy.component.html',
})
export class AddNewPricingPolicyComponent implements OnInit {
  @Input() pricingPolicy: any;
  pricingPolicyForm: FormGroup;

  helpers = inject(HelpersService);
  activeDrawer = inject(NgbActiveOffcanvas);
  fb = inject(FormBuilder);
  dataService = inject(DataService);
  toast = inject(ToastService);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    this.initForm();
  }

  initForm(): void {
    let nameAr;
    let nameEn;
    let notes;
    if (this.pricingPolicy) {
      nameAr = this.pricingPolicy.NameAr;
      nameEn = this.pricingPolicy.NameEn;
      notes = this.pricingPolicy.Notes;
    }
    this.pricingPolicyForm = this.fb.group({
      nameAr: [nameAr, [Validators.required]],
      nameEn: [nameEn],
      notes: [notes],
    });
  }

  submit(): void {
    this.loadingService.start();
    if (this.pricingPolicy) {
      firstValueFrom(
        this.dataService
          .put(
            `${pricingPolicyApi}/UpdatePricingPolicy`,
            this.pricingPolicyForm.value,
            { params: { id: this.pricingPolicy.Id } }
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
          `${pricingPolicyApi}/CreatePricingPolicy`,
          this.pricingPolicyForm.value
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
