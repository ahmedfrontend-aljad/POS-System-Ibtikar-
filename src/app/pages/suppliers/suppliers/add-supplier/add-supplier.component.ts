import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { generalLookupsApi, suppliersApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbNavModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ToastService } from '@services/toast-service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { firstValueFrom, map, tap } from 'rxjs';

@Component({
  selector: 'app-add-supplier',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    TranslateModule,
    InlineSVGModule,
    NgbNavModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    SubmitButtonComponent,
  ],
  templateUrl: './add-supplier.component.html',
})
export class AddSupplierComponent implements OnInit {
  supplier: any;
  supplierInit: any;
  supplierForm: FormGroup;
  accTreeAccountsData: any[];
  accountsApi = `${generalLookupsApi}/GetAccountsByTrim`;
  priceTypesList = [
    {
      name: 'without',
      value: 1,
    },
    {
      name: 'pricesAccordingToContracts',
      value: 2,
    },
  ];
  dealingStatusList = [
    {
      name: 'dealing',
      value: 1,
    },
    {
      name: 'stopDealing',
      value: 2,
    },
  ];
  forwardSaleList = [
    {
      name: 'allow',
      value: 1,
    },
    {
      name: 'doNotAllow',
      value: 2,
    },
  ];

  helpers = inject(HelpersService);
  dataService = inject(DataService);
  fb = inject(FormBuilder);
  loadingService = inject(LoadingService);
  toast = inject(ToastService);
  router = inject(Router);
  route = inject(ActivatedRoute);

  ngOnInit(): void {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.supplier),
        tap((res) => {
          if (res?.IsSuccess) {
            this.supplier = res?.Obj;
            if (this.supplier?.SupplierAccountID) {
              this.accTreeAccountsData = [
                {
                  Id: this.supplier?.SupplierAccountID,
                  NameAr: this.supplier?.SupplierAccountName,
                },
              ];
            }
          }
        })
      )
    );
    this.initForm();
    this.getSupplierInit();
  }

  getSupplierInit(): void {
    firstValueFrom(
      this.dataService.get(`${suppliersApi}/SupplierManagementInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.supplierInit = res.Obj;
            if (!this.supplier) {
              this.supplierForm.patchValue({
                docNo: `${this.supplierInit.suppliercode}`,
                supplierCode: `${this.supplierInit.suppliercode}`,
              });
            }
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
    let notes;
    let supplierCode;
    let docNo;
    let vatClient = true;
    let supplierAsClient = false;
    let privateCoding;
    let priceTypeId;
    let forwardSaleId;
    let handlingStatusId;
    let discountPercentage = 0;
    let defaultDiscPer = 0;
    let representative;
    let representativeId;
    let suppliersGroup;
    let suppliersGroupId;
    let address;
    let website;
    let email;
    let facebook;
    let whatsapp;
    let phone1;
    let phone2;
    let phone3;
    let phone4;
    let mobile1;
    let mobile2;
    let mobile3;
    let mobile4;
    let taxNo;
    let commercialNo;
    let nationalID;
    let nationalAddress;
    let firstTransaction = new Date();
    let specialNumber;
    let street;
    let district;
    let governorate;
    let numberOfCritedDayes = 0;
    let notesOfCritedConditions;
    let paymentCount = 0;
    let isSubSupplier = false;
    let clientGroups;
    let mainSupplierId;
    let mainSupplier;
    let supplierAccount;
    let supplierAccountCode;
    let supplierAccountID;
    let supplierAccountName;

    if (this.supplier) {
      id = this.supplier.Id;
      branchId = this.supplier.BranchId;
      nameAr = this.supplier.NameAr;
      nameEn = this.supplier.NameEn;
      notes = this.supplier.Notes;
      supplierCode = this.supplier.SupplierCode;
      docNo = this.supplier.DocNo;
      vatClient = this.supplier.VatClient;
      supplierAsClient = this.supplier.SupplierAsClient;
      privateCoding = this.supplier.PrivateCoding;
      priceTypeId = this.supplier.PriceTypeId || null;
      forwardSaleId = this.supplier.ForwardSaleId || null;
      handlingStatusId = this.supplier.handlingStatusId || null;
      discountPercentage = this.supplier.DiscountPercentage;
      defaultDiscPer = this.supplier.DefaultDiscPer;
      representative = this.supplier.Representative;
      representativeId = this.supplier.RepresentativeId || null;
      suppliersGroup = this.supplier.SuppliersGroup;
      suppliersGroupId = this.supplier.SuppliersGroupId || null;
      address = this.supplier.Address;
      website = this.supplier.WebSite;
      email = this.supplier.Email;
      facebook = this.supplier.FaceBook;
      whatsapp = this.supplier.WhatsApp;
      phone1 = this.supplier.Phone1;
      phone2 = this.supplier.Phone2;
      phone3 = this.supplier.Phone3;
      phone4 = this.supplier.Phone4;
      mobile1 = this.supplier.Mobile1;
      mobile2 = this.supplier.Mobile2;
      mobile3 = this.supplier.Mobile3;
      mobile4 = this.supplier.Mobile4;
      taxNo = this.supplier.TaxNo;
      commercialNo = this.supplier.CommercialNo;
      nationalID = this.supplier.NationalId;
      nationalAddress = this.supplier.NationalAddress;
      firstTransaction = new Date(this.supplier.FirstTransaction);
      specialNumber = this.supplier.SpecialNumber;
      street = this.supplier.Street;
      district = this.supplier.District;
      governorate = this.supplier.Governorate;
      numberOfCritedDayes = this.supplier.NumberOfCritedDayes;
      notesOfCritedConditions = this.supplier.NotesOfCritedConditions;
      paymentCount = this.supplier.PaymentCount;
      isSubSupplier = this.supplier.IsSubSupplier;
      clientGroups = this.supplier.clientGroups || null;
      mainSupplier = this.supplier.MainSupplier;
      mainSupplierId = this.supplier.MainSupplierId || null;
      supplierAccountID = this.supplier?.SupplierAccountID || null;
      supplierAccount = this.supplier?.SupplierAccount;
      supplierAccountCode = this.supplier?.SupplierAccountCode;
      supplierAccountName = this.supplier?.SupplierAccountName;
    }

    this.supplierForm = this.fb.group({
      id: [id],
      branchId: [branchId],
      nameAr: [nameAr, [Validators.required]],
      nameEn: [nameEn],
      notes: [notes],
      supplierCode: [supplierCode],
      docNo: [docNo],
      vatClient: [vatClient],
      supplierAsClient: [supplierAsClient],
      privateCoding: [privateCoding],
      priceTypeId: [priceTypeId],
      address: [address],
      phone1: [phone1],
      phone2: [phone2],
      phone3: [phone3],
      phone4: [phone4],
      mobile1: [mobile1],
      mobile2: [mobile2],
      mobile3: [mobile3],
      mobile4: [mobile4],
      email: [email],
      website: [website],
      facebook: [facebook],
      whatsapp: [whatsapp],
      taxNo: [taxNo],
      commercialNo: [commercialNo],
      forwardSaleId: [forwardSaleId],
      discountPercentage: [discountPercentage],
      handlingStatusId: [handlingStatusId],
      nationalID: [nationalID],
      firstTransaction: [firstTransaction],
      numberOfCritedDayes: [numberOfCritedDayes],
      paymentCount: [paymentCount],
      notesOfCritedConditions: [notesOfCritedConditions],
      isSubSupplier: [isSubSupplier],
      nationalAddress: [nationalAddress],
      specialNumber: [specialNumber],
      street: [street],
      district: [district],
      governorate: [governorate],
      clientGroups: [clientGroups],
      suppliersGroup: [suppliersGroup],
      defaultDiscPer: [defaultDiscPer],
      representative: [representative],
      representativeId: [representativeId],
      suppliersGroupId: [suppliersGroupId, [Validators.required]],
      mainSupplierId: [mainSupplierId],
      mainSupplier: [mainSupplier],
      supplierAccount: [supplierAccount],
      supplierAccountCode: [supplierAccountCode],
      supplierAccountName: [supplierAccountName],
      supplierAccountID: [supplierAccountID],
    });
  }

  selectSupplierGroup(ev: any): void {
    if (ev) {
      this.supplierForm.patchValue({
        suppliersGroup: ev?.NameEn
          ? ev?.NameAr + ' - ' + ev?.NameEn
          : ev?.NameEn,
      });
    }
  }

  selectSalesPerson(ev: any): void {
    if (ev) {
      this.supplierForm.patchValue({
        representative: ev?.NameEn
          ? ev?.NameAr + ' - ' + ev?.NameEn
          : ev?.NameEn,
      });
    }
  }

  selectSupplier(ev: any): void {
    if (ev) {
      this.supplierForm.patchValue({
        mainSupplier: ev?.NameEn ? ev?.NameAr + ' - ' + ev?.NameEn : ev?.NameEn,
      });
    }
  }

  selectAccount(ev: any): void {
    if (!ev) {
      this.supplierForm.patchValue({
        supplierAccount: null,
        supplierAccountName: null,
        supplierAccountCode: null,
      });
      console.log(this.supplierForm.value);

      return;
    }
    this.supplierForm.patchValue({
      supplierAccount: ev?.Guid,
      supplierAccountName: ev?.NameAr,
      supplierAccountCode: ev?.AccCode,
    });
  }

  addSupplierAsClient(ev: any) {
    if (ev?.target?.checked && !this.supplier) {
      this.helpers.setFormControlValidator(this.supplierForm, 'clientGroups');
      return;
    }
    this.supplierForm
      .get('clientGroups')!
      .removeValidators(Validators.required);
    this.supplierForm.get('clientGroups')!.updateValueAndValidity();
  }

  submit(): void {
    this.loadingService.start();
    let formValue = {
      ...this.supplierForm.value,
      phone1: this.supplierForm.value.phone1?.e164Number,
      phone2: this.supplierForm.value.phone2?.e164Number,
      phone3: this.supplierForm.value.phone3?.e164Number,
      phone4: this.supplierForm.value.phone4?.e164Number,
      mobile1: this.supplierForm.value.mobile1?.e164Number,
      mobile2: this.supplierForm.value.mobile2?.e164Number,
      mobile3: this.supplierForm.value.mobile3?.e164Number,
      mobile4: this.supplierForm.value.mobile4?.e164Number,
      firstTransaction: this.helpers.formatDate(
        this.supplierForm.value.firstTransaction
      ),
      discountPercentage: this.supplierForm.value.defaultDiscPer,
    };
    this.helpers.cleanNullValues(formValue);
    if (this.supplier) {
      firstValueFrom(
        this.dataService.put(`${suppliersApi}/UpdateSupplier`, formValue).pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.updated, {
                classname: Toast.success,
              });
              this.router.navigateByUrl('/suppliers');
            }
          })
        )
      );
      return;
    }
    firstValueFrom(
      this.dataService.post(`${suppliersApi}/CreateSupplier`, formValue).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.loadingService.stop();
            this.toast.show(Toast.added, {
              classname: Toast.success,
            });
            this.router.navigateByUrl('/suppliers');
          }
        })
      )
    );
  }
}
