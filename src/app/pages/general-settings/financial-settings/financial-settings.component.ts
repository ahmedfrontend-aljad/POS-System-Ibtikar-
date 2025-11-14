import {
  FormGroup,
  Validators,
  FormBuilder,
  ReactiveFormsModule,
} from '@angular/forms';
import { Toast } from '@enums/toast.enum';
import { firstValueFrom, map, tap } from 'rxjs';
import { ActivatedRoute } from '@angular/router';
import { apiUrl } from '@constants/api.constant';
import { DataService } from '@services/data.service';
import { TranslateModule } from '@ngx-translate/core';
import { ToastService } from '@services/toast-service';
import { Component, inject, OnInit } from '@angular/core';
import { LoadingService } from '@services/loading.service';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { HelpersService } from '@services/helpers.service';
import { NgxSpinnerService } from 'ngx-spinner';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    SubmitButtonComponent,
    EbtikarSelectComponent,
  ],
  selector: 'app-financial-settings',
  templateUrl: './financial-settings.component.html',
})
export class FinancialSettingsComponent implements OnInit {
  financialSetting: any;
  customClients: any = [];
  customVatAccounts: any = [];
  customSalesAccounts: any = [];
  customSalesReturnAccounts: any = [];
  customBuysReturnAccounts: any = [];
  customAllowedDiscAccounts: any = [];
  customTreasuryCashAccounts: any = [];
  customSupplierAccounts: any = [];
  customBuysAccounts: any[];
  customEarnedDiscAccounts: any = [];
  customInsuranceDiscAccounts: any = [];
  customBuysVatAccounts: any = [];
  customStorageTransferAccounts: any = [];
  customBankAccounts: any = [];
  customPayedAccounts: any = [];
  customNotifyDebitAccounts: any = [];
  customNotifyCreditAccounts: any = [];
  customVatNotifyDebitAccounts: any = [];
  customVatNotifyCreditAccounts: any = [];
  customSpendStorageDebitAccounts: any[];
  customSpendStorageCreditAccounts: any[];
  customCostSoldGoodsAccount: any[] = [];
  customGoodsAccount: any[] = [];
  financialSettingsForm: FormGroup;
  financialSettingsApi = `${apiUrl}/XtraAndPOS_FinanceSettings/AccountsSearch`;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  helpers = inject(HelpersService);
  spinner = inject(NgxSpinnerService);
  modal = inject(NgbModal);

  ngOnInit(): void {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.financialSettings),
        tap((res) => {
          if (res?.IsSuccess) {
            this.financialSetting = res.Obj.financeSettings;
            this.fillSelectBoxWithData();
          }
        })
      )
    );
    this.initForm();
  }

  fillSelectBoxWithData(): void {
    this.customClients = this.getCustomsData(
      this.financialSetting.ClientsAccountID,
      this.financialSetting.ClientsAccountName
    );
    this.customVatAccounts = this.getCustomsData(
      this.financialSetting.VatAccountID,
      this.financialSetting.VatAccountName
    );
    this.customSalesAccounts = this.getCustomsData(
      this.financialSetting.SalesAccountID,
      this.financialSetting.SalesAccountName
    );
    this.customSalesReturnAccounts = this.getCustomsData(
      this.financialSetting.SalesReturnAccountID,
      this.financialSetting.SalesReturnAccountName
    );
    this.customBuysReturnAccounts = this.getCustomsData(
      this.financialSetting.BuysReturnAccountID,
      this.financialSetting.BuysReturnAccountName
    );
    this.customAllowedDiscAccounts = this.getCustomsData(
      this.financialSetting.AllowedDiscAccountID,
      this.financialSetting.AllowedDiscAccountName
    );
    this.customTreasuryCashAccounts = this.getCustomsData(
      this.financialSetting.TreasuryCashAccountID,
      this.financialSetting.TreasuryCashAccountName
    );
    this.customSupplierAccounts = this.getCustomsData(
      this.financialSetting.SupplierAccountID,
      this.financialSetting.SupplierAccountName
    );
    this.customBuysAccounts = this.getCustomsData(
      this.financialSetting.BuysAccountID,
      this.financialSetting.BuysAccountName
    );
    this.customEarnedDiscAccounts = this.getCustomsData(
      this.financialSetting.EarnedDiscAccountID,
      this.financialSetting.EarnedDiscAccountName
    );
    this.customInsuranceDiscAccounts = this.getCustomsData(
      this.financialSetting.InsuranceCompanyDiscAccountID,
      this.financialSetting.InsuranceCompanyDiscAccountName
    );
    this.customBuysVatAccounts = this.getCustomsData(
      this.financialSetting.BuysVatAccountID,
      this.financialSetting.BuysVatAccountName
    );
    this.customStorageTransferAccounts = this.getCustomsData(
      this.financialSetting.StorageTransferAccountID,
      this.financialSetting.StorageTransferAccountName
    );
    this.customBankAccounts = this.getCustomsData(
      this.financialSetting.BankAccountID,
      this.financialSetting.BankAccountName
    );
    this.customPayedAccounts = this.getCustomsData(
      this.financialSetting.PayedAccountID,
      this.financialSetting.PayedAccountName
    );

    this.customNotifyDebitAccounts = this.getCustomsData(
      this.financialSetting.NotifyDebitAccountID,
      this.financialSetting.NotifyDebitAccountName
    );
    this.customNotifyCreditAccounts = this.getCustomsData(
      this.financialSetting.NotifyCreditAccountID,
      this.financialSetting.NotifyCreditAccountName
    );
    this.customVatNotifyDebitAccounts = this.getCustomsData(
      this.financialSetting.VatNotifyDebitAccountID,
      this.financialSetting.VatNotifyDebitAccountName
    );
    this.customVatNotifyCreditAccounts = this.getCustomsData(
      this.financialSetting.VatNotifyCreditAccountID,
      this.financialSetting.VatNotifyCreditAccountName
    );
    this.customSpendStorageDebitAccounts = this.getCustomsData(
      this.financialSetting.SpendStorageDebitID,
      this.financialSetting.SpendStorageDebitName
    );
    this.customSpendStorageCreditAccounts = this.getCustomsData(
      this.financialSetting.SpendStorageCreditID,
      this.financialSetting.SpendStorageCreditName
    );
    //
    this.customCostSoldGoodsAccount = this.getCustomsData(
      this.financialSetting.CostSoldGoodsAccountID,
      this.financialSetting.CostSoldGoodsAccountName
    );
    this.customGoodsAccount = this.getCustomsData(
      this.financialSetting.GoodsAccountID,
      this.financialSetting.GoodsAccountName
    );
  }

  getCustomsData(id: number, name: string | null): any[] {
    return [
      {
        Id: id,
        NameAr: name,
      },
    ];
  }

  initForm(): void {
    let id = 0;
    let clientsAccount;
    let clientsAccountID;
    let clientsAccountName;
    let clientsAccountCode;
    let vatAccount;
    let vatAccountID;
    let vatAccountName;
    let vatAccountCode;
    let salesAccount;
    let salesAccountID;
    let salesAccountName;
    let salesAccountCode;
    let salesReturnAccount;
    let salesReturnAccountID;
    let salesReturnAccountName;
    let salesReturnAccountCode;
    let buysReturnAccount;
    let buysReturnAccountID;
    let buysReturnAccountName;
    let buysReturnAccountCode;
    let allowedDiscAccount;
    let allowedDiscAccountID;
    let allowedDiscAccountName;
    let allowedDiscAccountCode;
    let treasuryCashAccount;
    let treasuryCashAccountID;
    let treasuryCashAccountName;
    let treasuryCashAccountCode;
    let supplierAccount;
    let supplierAccountID;
    let supplierAccountName;
    let supplierAccountCode;
    let buysAccount;
    let buysAccountID;
    let buysAccountName;
    let buysAccountCode;
    let earnedDiscAccount;
    let earnedDiscAccountID;
    let earnedDiscAccountName;
    let earnedDiscAccountCode;
    let insuranceCompanyDiscAccount;
    let insuranceCompanyDiscAccountID;
    let insuranceCompanyDiscAccountName;
    let insuranceCompanyDiscAccountCode;
    let buysVatAccount;
    let buysVatAccountID;
    let buysVatAccountName;
    let buysVatAccountCode;
    let storageTransferAccount;
    let storageTransferAccountID;
    let storageTransferAccountName;
    let storageTransferAccountCode;
    let bankAccount;
    let bankAccountID;
    let bankAccountName;
    let bankAccountCode;
    let payedAccount;
    let payedAccountID;
    let payedAccountCode;
    let payedAccountName;
    let notifyDebitAccount;
    let notifyDebitAccountID;
    let notifyDebitAccountName;
    let notifyDebitAccountCode;
    let notifyCreditAccount;
    let notifyCreditAccountID;
    let notifyCreditAccountName;
    let notifyCreditAccountCode;
    let vatNotifyDebitAccount;
    let vatNotifyDebitAccountID;
    let vatNotifyDebitAccountName;
    let vatNotifyDebitAccountCode;
    let vatNotifyCreditAccount;
    let vatNotifyCreditAccountID;
    let vatNotifyCreditAccountName;
    let vatNotifyCreditAccountCode;
    let spendStorageDebitAccount;
    let spendStorageDebitID;
    let spendStorageDebitCode;
    let spendStorageDebitName;
    let spendStorageCreditAccount;
    let spendStorageCreditID;
    let spendStorageCreditCode;
    let spendStorageCreditName;
    let costSoldGoodsAccount;
    let costSoldGoodsAccountID;
    let costSoldGoodsAccountCode;
    let costSoldGoodsAccountName;
    let goodsAccount;
    let goodsAccountID;
    let goodsAccountCode;
    let goodsAccountName;

    if (this.financialSetting) {
      id = this.financialSetting.Id;
      clientsAccountID = this.financialSetting?.ClientsAccountID || null;
      vatAccountID = this.financialSetting?.VatAccountID || null;
      salesAccountID = this.financialSetting?.SalesAccountID || null;
      salesReturnAccountID =
        this.financialSetting?.SalesReturnAccountID || null;
      buysReturnAccountID = this.financialSetting?.BuysReturnAccountID || null;
      allowedDiscAccountID =
        this.financialSetting?.AllowedDiscAccountID || null;
      treasuryCashAccountID =
        this.financialSetting?.TreasuryCashAccountID || null;
      supplierAccountID = this.financialSetting?.SupplierAccountID || null;
      buysAccountID = this.financialSetting?.BuysAccountID || null;
      earnedDiscAccountID = this.financialSetting?.EarnedDiscAccountID || null;
      insuranceCompanyDiscAccountID =
        this.financialSetting?.InsuranceCompanyDiscAccountID || null;
      buysVatAccountID = this.financialSetting?.BuysVatAccountID || null;
      storageTransferAccountID =
        this.financialSetting?.StorageTransferAccountID || null;
      bankAccountID = this.financialSetting?.BankAccountID || null;
      payedAccountID = this.financialSetting?.PayedAccountID || null;
      notifyDebitAccountID =
        this.financialSetting?.NotifyDebitAccountID || null;
      notifyCreditAccountID =
        this.financialSetting?.NotifyCreditAccountID || null;
      vatNotifyDebitAccountID =
        this.financialSetting?.VatNotifyDebitAccountID || null;
      vatNotifyCreditAccountID =
        this.financialSetting?.VatNotifyCreditAccountID || null;
      vatNotifyCreditAccount = this.financialSetting.VatNotifyCreditAccount;
      vatNotifyCreditAccountName =
        this.financialSetting.VatNotifyCreditAccountName;
      vatNotifyCreditAccountCode =
        this.financialSetting.VatNotifyCreditAccountCode;
      clientsAccount = this.financialSetting.ClientsAccount;
      clientsAccountName = this.financialSetting.ClientsAccountName;
      clientsAccountCode = this.financialSetting.ClientsAccountCode;
      vatAccount = this.financialSetting.VatAccount;
      vatAccountName = this.financialSetting.VatAccountName;
      vatAccountCode = this.financialSetting.VatAccountCode;
      salesAccount = this.financialSetting.SalesAccount;
      salesAccountName = this.financialSetting.SalesAccountName;
      salesAccountCode = this.financialSetting.SalesAccountCode;
      salesReturnAccount = this.financialSetting.SalesReturnAccount;
      salesReturnAccountName = this.financialSetting.SalesReturnAccountName;
      salesReturnAccountCode = this.financialSetting.SalesReturnAccountCode;
      buysReturnAccount = this.financialSetting.BuysReturnAccount;
      buysReturnAccountName = this.financialSetting.BuysReturnAccountName;
      buysReturnAccountCode = this.financialSetting.BuysReturnAccountCode;
      allowedDiscAccount = this.financialSetting.AllowedDiscAccount;
      allowedDiscAccountName = this.financialSetting.AllowedDiscAccountName;
      allowedDiscAccountCode = this.financialSetting.AllowedDiscAccountCode;
      treasuryCashAccount = this.financialSetting.TreasuryCashAccount;
      treasuryCashAccountName = this.financialSetting.TreasuryCashAccountName;
      treasuryCashAccountCode = this.financialSetting.TreasuryCashAccountCode;
      supplierAccount = this.financialSetting.SupplierAccount;
      supplierAccountName = this.financialSetting.SupplierAccountName;
      supplierAccountCode = this.financialSetting.SupplierAccountCode;
      buysAccount = this.financialSetting.BuysAccount;
      buysAccountName = this.financialSetting.BuysAccountName;
      buysAccountCode = this.financialSetting.BuysAccountCode;
      earnedDiscAccount = this.financialSetting.EarnedDiscAccount;
      earnedDiscAccountName = this.financialSetting.EarnedDiscAccountName;
      earnedDiscAccountCode = this.financialSetting.EarnedDiscAccountCode;
      insuranceCompanyDiscAccount =
        this.financialSetting.InsuranceCompanyDiscAccount;
      insuranceCompanyDiscAccountName =
        this.financialSetting.InsuranceCompanyDiscAccountName;
      insuranceCompanyDiscAccountCode =
        this.financialSetting.InsuranceCompanyDiscAccountCode;
      buysVatAccount = this.financialSetting.BuysVatAccount;
      buysVatAccountName = this.financialSetting.BuysVatAccountName;
      buysVatAccountCode = this.financialSetting.BuysVatAccountCode;
      storageTransferAccount = this.financialSetting.StorageTransferAccount;
      storageTransferAccountName =
        this.financialSetting.StorageTransferAccountName;
      storageTransferAccountCode =
        this.financialSetting.StorageTransferAccountCode;
      bankAccount = this.financialSetting.BankAccount;
      bankAccountName = this.financialSetting.BankAccountName;
      bankAccountCode = this.financialSetting.BankAccountCode;
      payedAccount = this.financialSetting.PayedAccount;
      payedAccountCode = this.financialSetting.PayedAccountCode;
      payedAccountName = this.financialSetting.PayedAccountName;
      notifyDebitAccount = this.financialSetting.NotifyDebitAccount;
      notifyDebitAccountCode = this.financialSetting.NotifyDebitAccountCode;
      notifyDebitAccountName = this.financialSetting.NotifyDebitAccountName;
      vatNotifyDebitAccount = this.financialSetting.VatNotifyDebitAccount;
      vatNotifyDebitAccountCode =
        this.financialSetting.VatNotifyDebitAccountCode;
      vatNotifyDebitAccountName =
        this.financialSetting.VatNotifyDebitAccountName;
      notifyCreditAccount = this.financialSetting.NotifyCreditAccount;
      notifyCreditAccountCode = this.financialSetting.NotifyCreditAccountCode;
      notifyCreditAccountName = this.financialSetting.NotifyCreditAccountName;
      spendStorageDebitAccount = this.financialSetting.SpendStorageDebitAccount;
      spendStorageDebitID = this.financialSetting.SpendStorageDebitID || null;
      spendStorageDebitCode = this.financialSetting.SpendStorageDebitCode;
      spendStorageDebitName = this.financialSetting.SpendStorageDebitName;
      spendStorageCreditAccount =
        this.financialSetting.SpendStorageCreditAccount;
      spendStorageCreditID = this.financialSetting.SpendStorageCreditID || null;
      spendStorageCreditCode = this.financialSetting.SpendStorageCreditCode;
      spendStorageCreditName = this.financialSetting.SpendStorageCreditName;

      costSoldGoodsAccount = this.financialSetting.CostSoldGoodsAccount;
      costSoldGoodsAccountID =
        this.financialSetting.CostSoldGoodsAccountID || null;
      costSoldGoodsAccountCode = this.financialSetting.CostSoldGoodsAccountCode;
      costSoldGoodsAccountName = this.financialSetting.CostSoldGoodsAccountName;
      goodsAccount = this.financialSetting.GoodsAccount;
      goodsAccountID = this.financialSetting.GoodsAccountID || null;
      goodsAccountCode = this.financialSetting.GoodsAccountCode;
      goodsAccountName = this.financialSetting.GoodsAccountName;
    }
    this.financialSettingsForm = this.fb.group({
      id: [id],
      clientsAccount: [clientsAccount],
      vatAccount: [vatAccount],
      vatNotifyCreditAccountName: [vatNotifyCreditAccountName],
      vatNotifyCreditAccountCode: [vatNotifyCreditAccountCode],
      vatNotifyCreditAccountID: [
        vatNotifyCreditAccountID,
        [Validators.required],
      ],
      salesAccount: [salesAccount],
      allowedDiscAccount: [allowedDiscAccount],
      treasuryCashAccount: [treasuryCashAccount],
      supplierAccount: [supplierAccount],
      buysAccount: [buysAccount],
      earnedDiscAccount: [earnedDiscAccount],
      insuranceCompanyDiscAccount: [insuranceCompanyDiscAccount],
      buysVatAccount: [buysVatAccount],
      storageTransferAccount: [storageTransferAccount],
      bankAccount: [bankAccount],
      salesReturnAccount: [salesReturnAccount],
      buysReturnAccount: [buysReturnAccount],
      payedAccount: [payedAccount],
      notifyDebitAccount: [notifyDebitAccount],
      notifyCreditAccount: [notifyCreditAccount],
      vatNotifyDebitAccount: [vatNotifyDebitAccount],
      payedAccountID: [payedAccountID, [Validators.required]],
      payedAccountCode: [payedAccountCode],
      payedAccountName: [payedAccountName],
      clientsAccountCode: [clientsAccountCode],
      vatAccountCode: [vatAccountCode],
      vatNotifyCreditAccount: [vatNotifyCreditAccount],
      salesAccountCode: [salesAccountCode],
      clientsAccountID: [clientsAccountID, [Validators.required]],
      vatAccountID: [vatAccountID, [Validators.required]],
      salesAccountID: [salesAccountID, [Validators.required]],
      allowedDiscAccountID: [allowedDiscAccountID, [Validators.required]],
      treasuryCashAccountID: [treasuryCashAccountID, [Validators.required]],
      supplierAccountID: [supplierAccountID, [Validators.required]],
      buysAccountID: [buysAccountID, [Validators.required]],
      earnedDiscAccountID: [earnedDiscAccountID, [Validators.required]],
      insuranceCompanyDiscAccountID: [
        insuranceCompanyDiscAccountID,
        [Validators.required],
      ],
      buysVatAccountID: [buysVatAccountID, [Validators.required]],
      storageTransferAccountID: [
        storageTransferAccountID,
        [Validators.required],
      ],
      bankAccountID: [bankAccountID, [Validators.required]],
      salesReturnAccountID: [salesReturnAccountID, [Validators.required]],
      buysReturnAccountID: [buysReturnAccountID, [Validators.required]],
      notifyDebitAccountID: [notifyDebitAccountID, [Validators.required]],
      notifyCreditAccountID: [notifyCreditAccountID, [Validators.required]],
      vatNotifyDebitAccountID: [vatNotifyDebitAccountID, [Validators.required]],
      clientsAccountName: [clientsAccountName],
      vatAccountName: [vatAccountName],
      salesAccountName: [salesAccountName],
      allowedDiscAccountName: [allowedDiscAccountName],
      treasuryCashAccountName: [treasuryCashAccountName],
      supplierAccountName: [supplierAccountName],
      buysAccountName: [buysAccountName],
      earnedDiscAccountName: [earnedDiscAccountName],
      insuranceCompanyDiscAccountName: [insuranceCompanyDiscAccountName],
      buysVatAccountName: [buysVatAccountName],
      storageTransferAccountName: [storageTransferAccountName],
      salesReturnAccountName: [salesReturnAccountName],
      buysReturnAccountName: [buysReturnAccountName],
      bankAccountName: [bankAccountName],
      notifyDebitAccountName: [notifyDebitAccountName],
      notifyCreditAccountName: [notifyCreditAccountName],
      vatNotifyDebitAccountName: [vatNotifyDebitAccountName],
      allowedDiscAccountCode: [allowedDiscAccountCode],
      treasuryCashAccountCode: [treasuryCashAccountCode],
      supplierAccountCode: [supplierAccountCode],
      buysAccountCode: [buysAccountCode],
      earnedDiscAccountCode: [earnedDiscAccountCode],
      insuranceCompanyDiscAccountCode: [insuranceCompanyDiscAccountCode],
      buysVatAccountCode: [buysVatAccountCode],
      storageTransferAccountCode: [storageTransferAccountCode],
      bankAccountCode: [bankAccountCode],
      salesReturnAccountCode: [salesReturnAccountCode],
      buysReturnAccountCode: [buysReturnAccountCode],
      notifyDebitAccountCode: [notifyDebitAccountCode],
      vatNotifyDebitAccountCode: [vatNotifyDebitAccountCode],
      notifyCreditAccountCode: [notifyCreditAccountCode],
      spendStorageDebitID: [spendStorageDebitID, [Validators.required]],
      spendStorageCreditID: [spendStorageCreditID, [Validators.required]],
      spendStorageDebitCode: [spendStorageDebitCode],
      spendStorageDebitName: [spendStorageDebitName],
      spendStorageDebitAccount: [spendStorageDebitAccount],
      spendStorageCreditAccount: [spendStorageCreditAccount],
      spendStorageCreditCode: [spendStorageCreditCode],
      spendStorageCreditName: [spendStorageCreditName],
      costSoldGoodsAccount: [costSoldGoodsAccount],
      costSoldGoodsAccountID: [costSoldGoodsAccountID],
      costSoldGoodsAccountCode: [costSoldGoodsAccountCode],
      costSoldGoodsAccountName: [costSoldGoodsAccountName],
      goodsAccount: [goodsAccount],
      goodsAccountID: [goodsAccountID],
      goodsAccountCode: [goodsAccountCode],
      goodsAccountName: [goodsAccountName],
    });
  }

  selectedClientAccount(ev: any): void {
    if (!ev) {
      this.customClients = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      clientsAccount: ev?.Guid,
      clientsAccountName: ev?.NameAr || ev?.NameEn,
      clientsAccountCode: ev?.AccCode,
    });
  }

  selectedVatAccount(ev: any): void {
    if (!ev) {
      this.customVatAccounts = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      vatAccount: ev?.Guid,
      vatAccountName: ev?.NameAr || ev?.NameEn,
      vatAccountCode: ev?.AccCode,
    });
  }

  selectedSalesAccount(ev: any): void {
    if (!ev) {
      this.customSalesAccounts = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      salesAccount: ev?.Guid,
      salesAccountName: ev?.NameAr || ev?.NameEn,
      salesAccountCode: ev?.AccCode,
    });
  }

  selectedSalesReturnAccount(ev: any): void {
    if (!ev) {
      this.customSalesReturnAccounts = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      salesReturnAccount: ev?.Guid,
      salesReturnAccountName: ev?.NameAr || ev?.NameEn,
      salesReturnAccountCode: ev?.AccCode,
    });
  }

  selectedBuysReturnAccount(ev: any): void {
    if (!ev) {
      this.customBuysReturnAccounts = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      buysReturnAccount: ev?.Guid,
      buysReturnAccountName: ev?.NameAr || ev?.NameEn,
      buysReturnAccountCode: ev?.AccCode,
    });
  }

  selectedAllowedDiscAccount(ev: any): void {
    if (!ev) {
      this.customAllowedDiscAccounts = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      allowedDiscAccount: ev?.Guid,
      allowedDiscAccountName: ev?.NameAr || ev?.NameEn,
      allowedDiscAccountCode: ev?.AccCode,
    });
  }

  selectedTreasuryCashAccount(ev: any): void {
    if (!ev) {
      this.customTreasuryCashAccounts = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      treasuryCashAccount: ev?.Guid,
      treasuryCashAccountName: ev?.NameAr || ev?.NameEn,
      treasuryCashAccountCode: ev?.AccCode,
    });
  }

  selectedSupplierAccount(ev: any): void {
    if (!ev) {
      this.customSupplierAccounts = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      supplierAccount: ev?.Guid,
      supplierAccountName: ev?.NameAr || ev?.NameEn,
      supplierAccountCode: ev?.AccCode,
    });
  }

  selectedBuysAccount(ev: any): void {
    if (!ev) {
      this.customBuysAccounts = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      buysAccount: ev?.Guid,
      buysAccountName: ev?.NameAr || ev?.NameEn,
      buysAccountCode: ev?.AccCode,
    });
  }

  selectedEarnedDiscAccount(ev: any): void {
    if (!ev) {
      this.customEarnedDiscAccounts = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      earnedDiscAccount: ev?.Guid,
      earnedDiscAccountName: ev?.NameAr || ev?.NameEn,
      earnedDiscAccountCode: ev?.AccCode,
    });
  }

  selectedInsuranceCompanyDisc(ev: any): void {
    if (!ev) {
      this.customInsuranceDiscAccounts = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      insuranceCompanyDiscAccount: ev?.Guid,
      insuranceCompanyDiscAccountName: ev?.NameAr || ev?.NameEn,
      insuranceCompanyDiscAccountCode: ev?.AccCode,
    });
  }

  selectedInsuranceDiscAccount(ev: any): void {
    if (!ev) {
      this.customInsuranceDiscAccounts = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      InsuranceCompanyDiscAccount: ev?.Guid,
      InsuranceCompanyDiscAccountName: ev?.NameAr || ev?.NameEn,
      InsuranceCompanyDiscAccountCode: ev?.AccCode,
    });
  }

  selectedBuysVatAccount(ev: any): void {
    if (!ev) {
      this.customBuysVatAccounts = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      buysVatAccount: ev?.Guid,
      buysVatAccountName: ev?.NameAr || ev?.NameEn,
      buysVatAccountCode: ev?.AccCode,
    });
  }

  selectedStorageTransferAccount(ev: any): void {
    if (!ev) {
      this.customStorageTransferAccounts = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      storageTransferAccount: ev?.Guid,
      storageTransferAccountName: ev?.NameAr || ev?.NameEn,
      storageTransferAccountCode: ev?.AccCode,
    });
  }

  selectedBankAccount(ev: any): void {
    if (!ev) {
      this.customBankAccounts = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      bankAccount: ev?.Guid,
      bankAccountName: ev?.NameAr || ev?.NameEn,
      bankAccountCode: ev?.AccCode,
    });
  }

  selectedPayedAccount(ev: any): void {
    if (!ev) {
      this.customPayedAccounts = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      payedAccount: ev?.Guid,
      payedAccountName: ev?.NameAr || ev?.NameEn,
      payedAccountCode: ev?.AccCode,
    });
  }

  selectedNotifyDebitAccount(ev: any): void {
    if (!ev) {
      this.customNotifyDebitAccounts = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      notifyDebitAccount: ev?.Guid,
      notifyDebitAccountName: ev?.NameAr || ev?.NameEn,
      notifyDebitAccountCode: ev?.AccCode,
    });
  }

  selectedNotifyCreditAccount(ev: any): void {
    if (!ev) {
      this.customNotifyCreditAccounts = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      notifyCreditAccount: ev?.Guid,
      notifyCreditAccountName: ev?.NameAr || ev?.NameEn,
      notifyCreditAccountCode: ev?.AccCode,
    });
  }

  selectedVatNotifyDebitBankAccount(ev: any): void {
    if (!ev) {
      this.customVatNotifyDebitAccounts = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      vatNotifyDebitAccount: ev?.Guid,
      vatNotifyDebitAccountName: ev?.NameAr || ev?.NameEn,
      vatNotifyDebitAccountCode: ev?.AccCode,
    });
  }

  selectedVatNotifyCreditBankAccount(ev: any): void {
    if (!ev) {
      this.customVatNotifyCreditAccounts = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      vatNotifyCreditAccount: ev?.Guid,
      vatNotifyCreditAccountName: ev?.NameAr || ev?.NameEn,
      vatNotifyCreditAccountCode: ev?.AccCode,
    });
  }
  //
  selectedSpendStorageDebitAccount(ev: any): void {
    if (!ev) {
      this.customSpendStorageDebitAccounts = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      spendStorageDebitAccount: ev?.Guid,
      spendStorageDebitName: ev?.NameAr || ev?.NameEn,
      spendStorageDebitCode: ev?.AccCode,
    });
  }
  selectedSpendStorageCreditAccount(ev: any): void {
    if (!ev) {
      this.customSpendStorageCreditAccounts = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      spendStorageCreditAccount: ev?.Guid,
      spendStorageCreditName: ev?.NameAr || ev?.NameEn,
      spendStorageCreditCode: ev?.AccCode,
    });
  }

  selectedCostSoldGoodsAccount(ev: any): void {
    if (!ev) {
      this.customCostSoldGoodsAccount = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      costSoldGoodsAccount: ev?.Guid,
      costSoldGoodsAccountName: ev?.NameAr || ev?.NameEn,
      costSoldGoodsAccountCode: ev?.AccCode,
    });
  }

  selectedGoodsAccount(ev: any): void {
    if (!ev) {
      this.customGoodsAccount = [];
      return;
    }
    this.financialSettingsForm.patchValue({
      goodsAccount: ev?.Guid,
      goodsAccountName: ev?.NameAr || ev?.NameEn,
      goodsAccountCode: ev?.AccCode,
    });
  }

  getFinancialSettings(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPOS_FinanceSettings/FinanceSettingInit`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.financialSetting = res.Obj.financeSettings;
              this.fillSelectBoxWithData();
            }
          })
        )
    );
  }

     DeleteAll(): void {
     
         const modalRef = this.modal.open(ConfirmModalComponent);
      modalRef.componentInstance.modalInfo = {
        title: 'deleteSettings',
        description: `areYouSureToDeleteAll`,
      };
      modalRef.result.then((res) => {
        if (res) {
          this.spinner.show();
          firstValueFrom(
            this.dataService
              .delete(`${apiUrl}/XtraAndPOS_FinanceSettings/DeleteFinanceSettings`)
              .pipe(
                tap((res) => {
                  if (res?.IsSuccess) {
                    this.toast.show(Toast.deleted, {
                      classname: Toast.success,
                    });
              this.getFinancialSettings();
                  }
                })
              )
          );
        }
      });
    }
  submit(): void {
    this.loadingService.start();
    this.helpers.cleanNullValues(this.financialSettingsForm.value);
    firstValueFrom(
      this.dataService
        .put(
          `${apiUrl}/XtraAndPOS_FinanceSettings/UpdateFinanceSettings`,
          this.financialSettingsForm.value
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.updated, { classname: Toast.success });
              this.getFinancialSettings();
            }
          })
        )
    );
  }
}
