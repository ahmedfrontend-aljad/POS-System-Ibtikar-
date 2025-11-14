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
import { generalLookupsApi, itemCollectionsApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ToastService } from '@services/toast-service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgxSpinnerService } from 'ngx-spinner';
import { firstValueFrom, map, tap } from 'rxjs';

@Component({
  selector: 'app-add-item-collection',
  templateUrl: './add-item-collection.component.html',
  standalone: true,
  imports: [
    InlineSVGModule,
    TranslateModule,
    RouterModule,
    ReactiveFormsModule,
    EbtikarSelectComponent,
    EbtikarInputComponent,
    SubmitButtonComponent,
  ],
})
export class AddItemCollectionComponent implements OnInit {
  itemCollection: any;
  initData: any;
  itemCollectionForm: FormGroup;
  fromUnits: any[] = [];
  fromItems: any[] = [];
  toUnits: any[] = [];
  toItems: any[] = [];
  itemsByTermApi = `${generalLookupsApi}/GetAllItemsByTrim`;

  spinner = inject(NgxSpinnerService);
  dataService = inject(DataService);
  fb = inject(FormBuilder);
  router = inject(Router);
  route = inject(ActivatedRoute);
  loadingService = inject(LoadingService);
  toast = inject(ToastService);
  helpers = inject(HelpersService);

  ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res?.itemCollection),
        tap((res) => {
          if (res?.IsSuccess) {
            this.itemCollection = res?.Obj.CollectingItemsTrans;
          }
        })
      )
    );
    this.initForm();
    this.getPageInit();
  }

  getPageInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${itemCollectionsApi}/CollectingItemsInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.spinner.hide();
            this.initData = res.Obj;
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
    let branchName;
    let date;
    let docDate = new Date();
    let docNo;
    let docType;
    let toStoreId;
    let toStoreName;
    let fromStoreId;
    let fromStoreName;
    let totalInvoice = 0;
    let totalDisc = 0;
    let totalInvoiceAfterDisc = 0;
    let totalInvoiceVatAmount = 0;
    let totalInvoiceAfterVat = 0;
    let qtyFrom;
    let qtyTo;
    let itemIDFrom;
    let itemCodeFrom;
    let productIdFrom;
    let productCodeFrom;
    let productBarcodeFrom;
    let unitNameFrom;
    let unitIdFrom;
    let itemIDTo;
    let itemCodeTo;
    let productIdTo;
    let productCodeTo;
    let productBarcodeTo;
    let unitNameTo;
    let unitIdTo;
    let productNameFrom;
    let itemNameFrom;
    let productNameTo;
    let itemNameTo;
    let priceFrom;
    let priceTo;

    if (this.itemCollection) {
      id = this.itemCollection.Id;
      nameAr = this.itemCollection.NameAr;
      nameEn = this.itemCollection.NameEn;
      branchId = this.itemCollection.BranchId;
      branchName = this.itemCollection.BranchName;
      date = new Date(this.itemCollection.Date);
      docDate = new Date(this.itemCollection.DocDate);
      docNo = this.itemCollection.DocNo;
      docType = this.itemCollection.DocType;
      toStoreId = this.itemCollection.ToStoreId;
      toStoreName = this.itemCollection.ToStoreName;
      fromStoreId = this.itemCollection.FromStoreId;
      fromStoreName = this.itemCollection.FromStoreName;
      totalInvoice = this.itemCollection.TotalInvoice;
      totalDisc = this.itemCollection.TotalDisc;
      totalInvoiceAfterDisc = this.itemCollection.TotalInvoiceAfterDisc;
      totalInvoiceVatAmount = this.itemCollection.TotalInvoiceVatAmount;
      totalInvoiceAfterVat = this.itemCollection.TotalInvoiceAfterVat;
      qtyFrom = this.itemCollection.QtyFrom;
      qtyTo = this.itemCollection.QtyTo;
      itemIDFrom = this.itemCollection.ItemIDFrom;
      itemCodeFrom = this.itemCollection.ItemCodeFrom;
      productIdFrom = this.itemCollection.ProductIdFrom;
      productCodeFrom = this.itemCollection.ProductCodeFrom;
      productBarcodeFrom = this.itemCollection.ProductBarcodeFrom;
      unitNameFrom = this.itemCollection.UnitNameFrom;
      unitIdFrom = this.itemCollection.UnitIdFrom;
      itemIDTo = this.itemCollection.ItemIDTo;
      itemCodeTo = this.itemCollection.ItemCodeTo;
      productIdTo = this.itemCollection.ProductIdTo;
      productCodeTo = this.itemCollection.ProductCodeTo;
      productBarcodeTo = this.itemCollection.ProductBarcodeTo;
      unitNameTo = this.itemCollection.UnitNameTo;
      unitIdTo = this.itemCollection.UnitIdTo;
      productNameFrom = this.itemCollection.ProductNameFrom;
      itemNameFrom = this.itemCollection.ItemNameFrom;
      productNameTo = this.itemCollection.ProductNameTo;
      itemNameTo = this.itemCollection.ItemNameTo;
      priceFrom = this.itemCollection.PriceFrom;
      priceTo = this.itemCollection.PriceTo;
      this.toUnits = [{ UnitId: unitIdTo, UnitName: unitNameTo }];
      this.fromUnits = [{ UnitId: unitIdFrom, UnitName: unitNameFrom }];
      this.fromItems = [{ Id: itemIDFrom, NameAr: itemNameFrom }];
      this.toItems = [{ Id: itemIDTo, NameAr: itemNameTo }];
    }

    this.itemCollectionForm = this.fb.group({
      id: [id],
      nameAr: [nameAr],
      nameEn: [nameEn],
      branchId: [branchId],
      branchName: [branchName],
      date: [date],
      docDate: [docDate],
      docNo: [docNo],
      docType: [docType],
      toStoreId: [toStoreId, [Validators.required]],
      toStoreName: [toStoreName],
      fromStoreId: [fromStoreId, [Validators.required]],
      fromStoreName: [fromStoreName],
      totalInvoice: [totalInvoice],
      totalDisc: [totalDisc],
      totalInvoiceAfterDisc: [totalInvoiceAfterDisc],
      totalInvoiceVatAmount: [totalInvoiceVatAmount],
      totalInvoiceAfterVat: [totalInvoiceAfterVat],
      qtyFrom: [qtyFrom, [Validators.required]],
      qtyTo: [qtyTo, [Validators.required]],
      itemIDFrom: [itemIDFrom, [Validators.required]],
      itemCodeFrom: [itemCodeFrom],
      productIdFrom: [productIdFrom],
      productCodeFrom: [productCodeFrom],
      productBarcodeFrom: [productBarcodeFrom],
      unitNameFrom: [unitNameFrom],
      unitIdFrom: [unitIdFrom, [Validators.required]],
      itemIDTo: [itemIDTo, [Validators.required]],
      itemCodeTo: [itemCodeTo],
      productIdTo: [productIdTo],
      productCodeTo: [productCodeTo],
      productBarcodeTo: [productBarcodeTo],
      unitNameTo: [unitNameTo],
      unitIdTo: [unitIdTo, [Validators.required]],
      productNameFrom: [productNameFrom],
      itemNameFrom: [itemNameFrom],
      productNameTo: [productNameTo],
      itemNameTo: [itemNameTo],
      priceFrom: [priceFrom, [Validators.required]],
      priceTo: [priceTo, [Validators.required]],
    });
  }

  selectFromStore(ev: any): void {
    this.itemCollectionForm.patchValue({ fromStoreName: ev?.NameAr || '' });
  }

  selectToStore(ev: any): void {
    this.itemCollectionForm.patchValue({ fromStoreName: ev?.NameAr || '' });
  }

  selectItemTo(ev: any): void {
    this.toUnits = ev?.ItemUnits || [];
    this.itemCollectionForm.patchValue({
      itemCodeTo: ev?.Code || null,
      itemNameTo: ev.NameAr || null,
    });
  }

  selectUnitTo(ev: any): void {
    this.itemCollectionForm.patchValue({
      productIdTo: ev?.Id || null,
      productCodeTo: ev?.Code || null,
      productBarcodeTo: ev?.Barcode || null,
      unitNameTo: ev?.UnitName || null,
      productNameTo: ev?.NameAr || null,
      priceTo: ev?.Price || 0,
    });
  }

  selectItemFrom(ev: any): void {
    this.fromUnits = ev?.ItemUnits || [];
    this.itemCollectionForm.patchValue({
      itemCodeFrom: ev?.Code || null,
      itemNameFrom: ev?.NameAr || null,
    });
  }

  selectUnitFrom(ev: any): void {
    this.itemCollectionForm.patchValue({
      productIdFrom: ev?.Id || null,
      productCodeFrom: ev?.Code || null,
      productBarcodeFrom: ev?.Barcode || null,
      unitNameFrom: ev?.UnitName || null,
      productNameFrom: ev?.NameAr || null,
      priceFrom: ev?.Price || 0,
    });
  }

  submit(): void {
    let formVal = {
      ...this.itemCollectionForm.value,
      docDate: this.helpers.formatDate(this.itemCollectionForm.value.docDate),
    };
    this.helpers.cleanNullValues(formVal);
    this.loadingService.start();
    if (this.itemCollection) {
      firstValueFrom(
        this.dataService
          .put(`${itemCollectionsApi}/UpdateCollectingItems`, formVal)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/items-collections');
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(`${itemCollectionsApi}/CreateCollectingItems`, formVal)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, { classname: Toast.success });
              this.router.navigateByUrl('/items-collections');
            }
          })
        )
    );
  }
}
