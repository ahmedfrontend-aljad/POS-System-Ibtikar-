import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormArray, FormGroup, FormControl, ReactiveFormsModule, AbstractControl } from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-contract-allowance',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    TranslateModule,
  ],
  templateUrl: './contract-allowance.component.html',
})
export class ContractAllowanceComponent {
  @Input() formContract!: FormGroup;
  @Input() allowanceData: any[] = [];
  @Input() allowanceTypeData: any[] = [];
  @Input() allowanceValueTypeData: any[] = [];
  @Input() allowancePaidTimes: any[] = [];

  get allowances(): FormArray {
    return this.formContract.get('allowances') as FormArray;
  }

  addAllowance(): void {
    this.allowances.push(
      new FormGroup({
        allowanceId: new FormControl(null),
        allowanceType: new FormControl(null),
        allowanceValueType: new FormControl(null),
        allowanceValue: new FormControl(null),
        allowancePaidTimeId: new FormControl(null),
      })
    );
  }

  removeAllowance(index: number): void {
    this.allowances.removeAt(index);
  }
  castToFormGroup(control: AbstractControl): FormGroup {
    return control as FormGroup;
  }
}
