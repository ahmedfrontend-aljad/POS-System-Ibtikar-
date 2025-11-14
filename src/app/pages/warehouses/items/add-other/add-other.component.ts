import { Component, Input } from '@angular/core';
import { FormArray, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';

@Component({
  selector: 'app-add-other',
  standalone: true,
  imports: [ReactiveFormsModule, EbtikarInputComponent, EbtikarSelectComponent],
  templateUrl: './add-other.component.html',
})
export class AddOtherComponent {
  @Input() form: FormGroup;
  @Input() itemInit: any;
  typeOfProfitList = [
    {
      name: 'percent',
      value: 1,
    },
    {
      name: 'value',
      value: 2,
    },
  ];

  get linesArray(): FormArray {
    return this.form.get('itemUnits') as FormArray;
  }

  changedModel(ev: any): void {
    if (ev.target.value) {
      if (this.linesArray?.controls?.length) {
        this.linesArray.controls.forEach((group: any) => {
          group.patchValue({
            model: ev.target.value,
          });
        });
      }
    }
  }

  changedModelType(ev: any): void {
    if (ev.target.value) {
      if (this.linesArray?.controls?.length) {
        this.linesArray.controls.forEach((group: any) => {
          group.patchValue({
            modelType: ev.target.value,
          });
        });
      }
    }
  }

  selectedSupplier(ev: any): void {
    if (ev) {
      this.form.patchValue({ supplierName: ev?.NameAr || ev?.NameEn });
      if (this.linesArray?.controls?.length) {
        this.linesArray.controls.forEach((group: any) => {
          group.patchValue({
            supplierId: ev?.Id,
          });
        });
      }
    }
  }
}
