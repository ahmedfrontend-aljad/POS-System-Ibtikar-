import { Component, EventEmitter, inject, Input, Output } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { AddItemGroupComponent } from '../../item-groups/add-item-group/add-item-group.component';
import { NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { CommonModule } from '@angular/common';
import { TableModule } from 'primeng/table';
import { DataService } from '@services/data.service';
import { apiUrl, generalLookupsApi } from '@constants/api.constant';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-add-items-data',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    TranslateModule,
    CommonModule,
    TableModule,
  ],
  templateUrl: './add-items-data.component.html',
})
export class AddItemsDataComponent {
  @Input() form: FormGroup;
  @Input() itemInit: any;
  @Input() item: any;

  @Output() emitChange = new EventEmitter();
  itemsByTermApi = `${generalLookupsApi}/GetAllItemsByTrim`;

  translate = inject(TranslateService);
  offcanvasService = inject(NgbOffcanvas);
  dataService = inject(DataService);
  fb = inject(FormBuilder);
  ingredientItemUnit: any[] = [];
  couponItemUnit: any[] = [];
  availableItems: any[] = [];
  ingredientItem: any[] = [];
  couponItem: any[] = [];

  async ngOnInit(): Promise<void> {
    if (!this.form.get('itemType')?.value) {
      this.form.get('itemType')?.setValue(1);
    }
    if (!this.form.get('recipeItems')) {
      this.form.addControl('recipeItems', this.fb.array([]));
    }
    if (!this.form.get('couponItems')) {
      this.form.addControl('couponItems', this.fb.array([]));
    }
    if (this.item?.itemData?.RecipeItems?.length) {
      this.form.patchValue({ itemType: 2 });
      for (const recipeItem of this.item.itemData.RecipeItems) {
        await this.addRecipeItem(recipeItem);
      }
    }
    debugger
    if (this.item?.itemData?.CouponItems?.length) {
      this.form.patchValue({ itemType: 3 });
      for (const couponItem of this.item.itemData.CouponItems) {
        await this.addCouponItem(couponItem);
      }
    }
  }

  get linesArray(): FormArray {
    return this.form.get('itemUnits') as FormArray;
  }

  get recipeItems(): FormArray {
    return this.form.get('recipeItems') as FormArray;
  }

  get couponItems(): FormArray {
    return this.form.get('couponItems') as FormArray;
  }

  async addRecipeItem(value?: any): Promise<void> {
    const recipeItem = this.fb.group({
      ingredientItemId: [value?.IngredientItemId || null, Validators.required],
      ingredientItemUnitId: [value?.IngredientItemUnitId || null, Validators.required],
      ingredientItemUnitName: [value?.IngredientItemUnitName || ''],
      ingredientItemName: [value?.IngredientItemName || ''],
      quantity: [value?.Quantity || 1, [Validators.required, Validators.min(1)]],
    });

    this.recipeItems.push(recipeItem);
    const index = this.recipeItems.length - 1;

    if (value?.IngredientItemId) {
      this.ingredientItem[index] = [{
        Id: value.IngredientItemId,
        NameAr: value.IngredientItemName || '',
      }];
      this.ingredientItemUnit[index] = [{
        UnitId: value.IngredientItemUnitId,
        UnitName: value.IngredientItemUnitName || '',
      }];
      recipeItem.patchValue({
        ingredientItemId: value.IngredientItemId,
        ingredientItemUnitId: value.IngredientItemUnitId,
        ingredientItemUnitName: value.IngredientItemUnitName,
        ingredientItemName: value.IngredientItemName,
        quantity: value.Quantity,
      });
    }
  }

  async addCouponItem(value?: any): Promise<void> {
    const couponItem = this.fb.group({
      couponItemId: [value?.CouponItemId || null, Validators.required],
      couponUnitId: [value?.couponUnitId || null, Validators.required],
      couponUnitName: [value?.couponUnitName || ''],
      couponItemName: [value?.CouponItemName || ''],
      quantity: [value?.Quantity || 1, [Validators.required, Validators.min(1)]],
    });

    this.couponItems.push(couponItem);
    const index = this.couponItems.length - 1;

    if (value?.CouponItemId) {
      this.couponItem[index] = [{
        Id: value.CouponItemId,
        NameAr: value.CouponItemName || '',
      }];
      this.couponItemUnit[index] = [{
        UnitId: value.CouponUnitId,
        UnitName: value.CouponUnitName || '',
      }];
      debugger
      couponItem.patchValue({
        couponItemId: value.CouponItemId,
        couponUnitId: value.CouponUnitId,
        couponUnitName: value.CouponUnitName,
        couponItemName: value.CouponItemName,
        quantity: value.Quantity,
      });
    }
  }

  removeRecipeItem(index: number): void {
    this.recipeItems.removeAt(index);
  }

  removeCouponItem(index: number): void {
    this.couponItems.removeAt(index);
  }

  onItemSelected(ev: any, i: number, type: 'recipe' | 'coupon'): void {
    const form = type === 'recipe' ? this.recipeItems.controls[i] as FormGroup : this.couponItems.controls[i] as FormGroup;
    const itemArray = type === 'recipe' ? this.ingredientItem : this.couponItem;
    const unitArray = type === 'recipe' ? this.ingredientItemUnit : this.couponItemUnit;

    if (!ev) {
      unitArray[i] = [];
      itemArray[i] = null;
      form.reset();
      return;
    }
    unitArray[i] = ev ? ev?.ItemUnits : [];
    itemArray[i] = [{ Id: ev?.Id, NameAr: ev?.NameAr }];
    form.patchValue({
      [type === 'recipe' ? 'ingredientItemId' : 'couponItemId']: itemArray[i][0]?.Id,
      [type === 'recipe' ? 'ingredientItemUnitId' : 'couponUnitId']: unitArray[i][0]?.UnitId,
      [type === 'recipe' ? 'ingredientItemName' : 'couponItemName']: itemArray[i][0]?.NameAr,
      [type === 'recipe' ? 'ingredientItemUnitName' : 'couponUnitName']: unitArray[i][0]?.UnitName,
    });
  }

  onUnitSelected(event: any, i: number, type: 'recipe' | 'coupon'): void {
    const form = type === 'recipe' ? this.recipeItems.controls[i] : this.couponItems.controls[i];
    form.patchValue({
      [type === 'recipe' ? 'ingredientItemUnitName' : 'couponUnitName']: event.UnitName,
    });
  }

  onItemTypeChange(): void {
    const itemType = this.form.get('itemType')?.value;
    if (itemType === 1) {
      while (this.recipeItems.length) {
        this.recipeItems.removeAt(0);
      }
      while (this.couponItems.length) {
        this.couponItems.removeAt(0);
      }
    } else if (itemType === 2) {
      while (this.couponItems.length) {
        this.couponItems.removeAt(0);
      }
      if (!this.recipeItems.length) {
        this.addRecipeItem();
      }
    } else if (itemType === 3) {
      while (this.recipeItems.length) {
        this.recipeItems.removeAt(0);
      }
      if (!this.couponItems.length) {
        this.addCouponItem();
      }
    }
  }

  selectedItemGroup(ev: any): void {
    if (ev) {
      this.form.patchValue({ itemGroupCode: ev?.Code });
      if (this.linesArray?.controls?.length) {
        this.linesArray.controls.forEach((group: any) => {
          group.patchValue({
            itemGroupId: ev.Id,
          });
        });
      }
    }
  }

  changedVat(ev: any): void {
    if (ev.target.value) {
      if (this.linesArray?.controls?.length) {
        this.linesArray.controls.forEach((group: any) => {
          group.patchValue({
            vat: ev.target.value,
          });
        });
      }
    }
  }

  changeTobagoVat(ev: any): void {
    if (ev?.value) {
      if (this.linesArray?.controls?.length) {
        this.linesArray.controls.forEach((group: any) => {
          group.patchValue({
            tobagoVat: ev.value,
          });
        });
      }
    }
  }

  changeItemCode(ev: any): void {
    if (ev.target.value) {
      if (this.linesArray?.controls?.length) {
        this.linesArray.controls.forEach((group) => {
          group.patchValue({
            code: ev.target.value,
            manualCode: ev.target.value,
            itemCode: ev.target.value,
          });
        });
      }
    }
  }

  checkItemTobago(ev: any): void {
    if (this.linesArray?.controls?.length) {
      this.linesArray.controls.forEach((group: any) => {
        group.patchValue({
          isTobago: ev.target.checked,
        });
      });
    }
  }

  changeDealingExpiryDate(ev: any): void {
    if (this.linesArray?.controls?.length) {
      this.linesArray.controls.forEach((group: any) => {
        group.patchValue({
          dealingExpiryDate: ev.target.checked,
        });
      });
    }
  }

  openItemGroupDrawer() {
    const offCanvasRef = this.offcanvasService.open(AddItemGroupComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
    offCanvasRef.result.then((result) => {
      if (result) {
        this.emitChange.emit();
      }
    });
  }
}