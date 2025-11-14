import {
  AfterViewChecked,
  AfterViewInit,
  Component,
  inject,
  Input,
  OnInit,
  QueryList,
  ViewChildren,
} from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
} from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { generalLookupsApi } from '@constants/api.constant';
import { AppArrowFocusDirective } from '@directives/app-arrow-focus.directive';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { HelpersService } from '@services/helpers.service';
import { TableModule } from 'primeng/table';

@Component({
  selector: 'app-free-items-popup',
  templateUrl: './free-items-popup.component.html',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TableModule,
    TranslateModule,
    EbtikarSelectComponent,
    EbtikarInputComponent,
    AppArrowFocusDirective,
    SubmitButtonComponent,
  ],
})
export class FreeItemsPopupComponent
  implements OnInit, AfterViewChecked, AfterViewChecked
{
  @Input() freeItemsFromApi: any;
  @Input() parentId: number;

  freeItemsForm: FormGroup;
  @ViewChildren('barcodeSelect')
  items: any[] = [];
  units: any[] = [];
  shouldFocus = false;
  selects: QueryList<EbtikarSelectComponent>;
  itemsByTermApi = `${generalLookupsApi}/GetAllItemsByTrim`;
  itemsByBarcodeApi = `${generalLookupsApi}/GetItemByBarcode`;

  fb = inject(FormBuilder);
  modal = inject(NgbActiveModal);
  helpers = inject(HelpersService);

  ngAfterViewChecked(): void {
    if (this.shouldFocus) {
      setTimeout(() => {
        this.selects?.last?.ngSelect?.focus();
        this.shouldFocus = false;
      }, 0);
    }
  }

  ngOnInit() {
    this.items = [];
    this.initForm();
    if (this.freeItemsFromApi?.length) {
      this.freeItemsFromApi.forEach((line: any, i: number) => {
        this.addFreeItem(line);
        this.units[i] = [
          {
            UnitId: line?.UniteId,
            UnitName: line?.UnitName,
          },
        ];
        setTimeout(() => {
          this.items[i] = [
            {
              Id: line?.ItemId,
              NameAr: line?.ItemUniteName,
            },
          ];
        });
      });
    }
  }
  initForm(): void {
    this.freeItemsForm = this.fb.group({
      freeItems: this.fb.array([]),
    });
  }

  get freeItemsArray(): FormArray {
    return this.freeItemsForm.get('freeItems')! as FormArray;
  }

  newFreeItem(value?: any): FormGroup {
    let id;
    let freeItemId;
    let itemId;
    let freeItemQuantity;
    let itemOfferDetailsId;
    let patchCode;
    let expirationDate;
    let productId;
    let itemUniteId;
    let barcode;
    let itemUniteName;
    let uniteId;
    let unitName;

    if (value) {
      id = value?.Id;
      freeItemId = value?.FreeItemId;
      itemId = value?.ItemId;
      uniteId = value?.UniteId;
      freeItemQuantity = value?.FreeItemQuantity;
      itemOfferDetailsId = value?.ItemOfferDetailsId;
      patchCode = value?.PatchCode;
      expirationDate = value?.ExpirationDate;
      productId = value?.ProductId;
      itemUniteId = value?.ItemUniteId;
      barcode = value?.Barcode;
      itemUniteName = value?.ItemUniteName;
      unitName = value?.UnitName;
    }

    return this.fb.group({
      id: [id],
      freeItemId: [freeItemId],
      itemId: [itemId],
      uniteId: [uniteId],
      freeItemQuantity: [freeItemQuantity],
      itemOfferDetailsId: [itemOfferDetailsId],
      patchCode: [patchCode],
      expirationDate: [expirationDate],
      productId: [productId],
      itemUniteId: [itemUniteId],
      barcode: [barcode],
      itemUniteName: [itemUniteName],
      unitName: [unitName],
    });
  }

  addFreeItem(value?: any): void {
    if (value) {
      this.freeItemsArray.push(this.newFreeItem(value));
      return;
    }
    this.freeItemsArray.push(this.newFreeItem());
    this.shouldFocus = true;
  }

  remove(i: number): void {
    this.freeItemsArray.removeAt(i);
  }

  selectItemByName(ev: any, i: number): void {
    this.items[i] = ev ? [ev] : [];
    this.units[i] = ev ? ev?.ItemUnits : [];
  }

  selectItemByBarcode(ev: any, i: number): void {
    let form = this.freeItemsArray.controls[i];
    this.items[i] = ev ? [ev.Item] : [];
    this.units[i] = ev ? [ev] : [];
    form.patchValue({
      itemId: ev?.ItemId || null,
      uniteId: ev?.UnitId || null,
      patchCode: ev?.patchcode || null,
      expirationDate: ev?.expirydate
        ? this.helpers.convertDateStringToDate(ev?.expirydate)
        : null,
      itemUniteId: ev.Id,
      productId: ev.Id,
      itemUniteName: ev?.Item?.NameAr,
      unitName: ev?.UnitName || null,
      freeItemId: this.parentId,
    });
    if (!this.checkHasEmptyLine()) {
      this.addFreeItem();
    }
  }

  selectedUnit(ev: any, i: number): void {
    let form = this.freeItemsArray.controls[i];
    form.patchValue({
      barcode: ev ? ev?.Barcode : null,
      itemUniteId: ev.Id,
      productId: ev.Id,
      itemUniteName: ev?.NameAr,
      unitName: ev?.UnitName || null,
      freeItemId: this.parentId,
    });
    if (!this.checkHasEmptyLine()) {
      this.addFreeItem();
    }
  }

  checkHasEmptyLine(): boolean {
    return this.freeItemsArray.controls.some(
      (control) => !control.value['itemId']
    );
  }

  submit(): void {
    let formValue = {
      ...this.freeItemsForm.value,
      freeItems: this.freeItemsArray.controls
        .map((control) => control.value)
        .filter((item: any) => item['itemId']),
    };
    this.helpers.cleanNullValues(formValue);
    this.modal.close(formValue.freeItems);
  }
}
