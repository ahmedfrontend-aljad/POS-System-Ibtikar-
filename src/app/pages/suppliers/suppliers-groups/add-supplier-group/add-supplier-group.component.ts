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
import { suppliersApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ToastService } from '@services/toast-service';
import { NgxSpinnerService } from 'ngx-spinner';
import { firstValueFrom, tap } from 'rxjs';

@Component({
  selector: 'app-add-supplier-group',
  standalone: true,
  imports: [
    EbtikarInputComponent,
    EbtikarSelectComponent,
    SubmitButtonComponent,
    TranslateModule,
    ReactiveFormsModule,
  ],
  templateUrl: './add-supplier-group.component.html',
})
export class AddSupplierGroupComponent implements OnInit {
  @Input() supplierGroup: any;
  supplierGroupForm: FormGroup;
  supplierGroupInit: any;

  helpers = inject(HelpersService);
  activeDrawer = inject(NgbActiveOffcanvas);
  fb = inject(FormBuilder);
  dataService = inject(DataService);
  toast = inject(ToastService);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    this.initForm();
    this.getSupplierGroupInit();
  }

  initForm(): void {
    let id;
    let branchId;
    let nameAr;
    let nameEn;
    let groupCode;
    let parentId;
    let parentName;
    let parentCode;
    let notes;
    if (this.supplierGroup) {
      id = this.supplierGroup.Id;
      branchId = this.supplierGroup.BranchId;
      nameAr = this.supplierGroup.NameAr;
      nameEn = this.supplierGroup.NameEn;
      groupCode = this.supplierGroup.GroupCode;
      parentId = this.supplierGroup.ParentId || null;
      parentName = this.supplierGroup.ParentName;
      parentCode = this.supplierGroup.ParentCode;
      notes = this.supplierGroup.Notes;
    }
    this.supplierGroupForm = this.fb.group({
      id: [id],
      branchId: [branchId],
      nameAr: [nameAr, [Validators.required]],
      nameEn: [nameEn],
      groupCode: [groupCode],
      parentId: [parentId],
      parentName: [parentName],
      parentCode: [parentCode],
      notes: [notes],
    });
  }

  getSupplierGroupInit(): void {
    firstValueFrom(
      this.dataService.get(`${suppliersApi}/SupplierManagementInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.supplierGroupInit = res.Obj;
            if (!this.supplierGroup) {
              this.supplierGroupForm.patchValue({
                groupCode: `${this.supplierGroupInit.suppliergroupcode}`,
              });
            }
          }
        })
      )
    );
  }

  selectSupplierGroup(ev: any): void {
    if (ev) {
      this.supplierGroupForm.patchValue({
        parentName: ev?.NameEn ? ev?.NameAr + ' - ' + ev?.NameEn : ev?.NameEn,
        parentCode: ev?.GroupCode,
      });
    }
  }

  submit(): void {
    this.helpers.cleanNullValues(this.supplierGroupForm.value);
    this.loadingService.start();
    if (this.supplierGroup) {
      firstValueFrom(
        this.dataService
          .put(
            `${suppliersApi}/UpdateSupplierGroup`,
            this.supplierGroupForm.value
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
          `${suppliersApi}/CreateSupplierGroup`,
          this.supplierGroupForm.value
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
