import { Component, inject, Input, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import {
  insuranceCompaniesApi,
  pricingPolicyApi,
} from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { ToastService } from '@services/toast-service';
import { NgxSpinnerService } from 'ngx-spinner';
import { firstValueFrom, tap } from 'rxjs';

@Component({
  selector: 'app-add-insurance-company',
  templateUrl: './add-insurance-company.component.html',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslateModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    SubmitButtonComponent,
  ],
})
export class AddInsuranceCompanyComponent implements OnInit {
  @Input() insuranceCompany: any;
  pageInit: any;
  pricePolicyList: any[];
  insuranceCompanyForm: FormGroup;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  dataService = inject(DataService);
  activeDrawer = inject(NgbActiveOffcanvas);
  spinner = inject(NgxSpinnerService);
  helpers = inject(HelpersService);

  ngOnInit() {
    this.getPricePolicyList();
    this.initForm();
    this.getPageInit();
  }

  getPageInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(`${insuranceCompaniesApi}/InsuranceCompanyInite`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              this.pageInit = res?.Obj;
              if (!this.insuranceCompany) {
                this.insuranceCompanyForm.patchValue({ no: res?.Obj.No });
              }
            }
          })
        )
    );
  }

  getPricePolicyList(): void {
    firstValueFrom(
      this.dataService.get(`${pricingPolicyApi}/PricingPolicyInfo`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.pricePolicyList = res.Obj.Obj.PricingManagement;
          }
        })
      )
    );
  }

  initForm(): void {
    let id;
    let branchId;
    let nameAr;
    let nameEn;
    let code;
    let notes;
    let no;
    let pricePolicyId;
    let pricePolicyName;
    let toleranceRatio;
    let discountRatio;
    if (this.insuranceCompany) {
      id = this.insuranceCompany.Id;
      branchId = this.insuranceCompany.BranchId;
      code = this.insuranceCompany.Code;
      nameAr = this.insuranceCompany.NameAr;
      nameEn = this.insuranceCompany.NameEn;
      notes = this.insuranceCompany.Notes;
      no = this.insuranceCompany.No;
      pricePolicyId = this.insuranceCompany.PricePolicyId;
      pricePolicyName = this.insuranceCompany.PricePolicyName;
      toleranceRatio = this.insuranceCompany.ToleranceRatio;
      discountRatio = this.insuranceCompany.DiscountRatio;
    }
    this.insuranceCompanyForm = this.fb.group({
      id: [id],
      branchId: [branchId],
      code: [code],
      nameEn: [nameEn],
      notes: [notes],
      no: [no],
      pricePolicyId: [pricePolicyId],
      pricePolicyName: [pricePolicyName],
      toleranceRatio: [toleranceRatio],
      discountRatio: [discountRatio],
      nameAr: [nameAr, [Validators.required]],
    });
  }

  selectPricePolicy(ev: any): void {
    this.insuranceCompanyForm.patchValue({
      pricePolicyName: ev?.NameAr || ev?.NameEn || null,
    });
  }

  submit(): void {
    this.spinner.show();
    this.helpers.cleanNullValues(this.insuranceCompanyForm.value);
    if (this.insuranceCompany) {
      firstValueFrom(
        this.dataService
          .put(
            `${insuranceCompaniesApi}/UpdateInsuranceCompany`,
            this.insuranceCompanyForm.value
          )
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.spinner.hide();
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
          `${insuranceCompaniesApi}/CreateInsuranceCompany`,
          this.insuranceCompanyForm.value
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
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
