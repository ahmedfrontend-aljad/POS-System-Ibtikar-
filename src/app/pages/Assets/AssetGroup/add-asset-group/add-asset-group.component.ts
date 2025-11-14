import { Component, inject, Input } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { apiUrl, branchesApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ToastService } from '@services/toast-service';
import { firstValueFrom, tap } from 'rxjs';

@Component({
  selector: 'app-add-asset-group',
  standalone: true,
  imports: [
    EbtikarInputComponent,
    EbtikarSelectComponent,
    SubmitButtonComponent,
    TranslateModule,
    ReactiveFormsModule,
  ],
  templateUrl: './add-asset-group.component.html',
})
export class AddAssetGroupComponent {
  @Input() assetGroup: any;
  assetGroupForm: FormGroup;
  assetsGroups: any;

  helpers = inject(HelpersService);
  activeDrawer = inject(NgbActiveOffcanvas);
  fb = inject(FormBuilder);
  dataService = inject(DataService);
  toast = inject(ToastService);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    this.getAssetGroups();
    this.initForm();
    this.getassetGroupNo();
  }

  getassetGroupNo(): void {
    firstValueFrom(
      this.dataService.get(`${apiUrl}/ExtraAndPOS_AssetGroup/AssetInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess && !this.assetGroup) {
            this.assetGroupForm.patchValue({ no: res.Obj?.No });
            this.assetGroupForm.patchValue({ code: res.Obj?.GroupCode });
          }
        })
      )
    );
  }

  getAssetGroups(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/ExtraAndPOS_AssetGroup/GetAssetGroupForDropDown`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.assetsGroups = res.Obj;
            }
          })
        )
    );
  }

  initForm(): void {
    let id;
    let branchId;
    let branchName;
    let nameAr;
    let nameEn;
    let notes;
    let level = 0;
    let code;
    let parentId;
    let isParent = false;
    if (this.assetGroup) {
      id = this.assetGroup.Id;
      nameAr = this.assetGroup.NameAr;
      nameEn = this.assetGroup.NameEn;
      notes = this.assetGroup.Notes;
      level = this.assetGroup.Level;
      code = this.assetGroup.Code;
      parentId = this.assetGroup.ParentId || null;
      isParent = this.assetGroup.IsParent;
    }
    this.assetGroupForm = this.fb.group({
      id: [id],
      branchId: [branchId],
      branchName: [branchName],
      nameAr: [nameAr, [Validators.required]],
      nameEn: [nameEn],
      notes: [notes],
      level: [level],
      code: [code],
      parentId: [parentId],
      isParent: [isParent],
    });
  }

  selectedassetGroup(ev: any) {
    this.assetGroupForm.patchValue({
      parentCode: ev?.code,
    });
  }

  submit(): void {
    this.loadingService.start();
    let formValue = { ...this.assetGroupForm.value };
    if (formValue?.code !== undefined && formValue?.code !== null) {
      formValue.code = String(formValue.code);
    }

    if (formValue?.assetGroupBranches?.length) {
      formValue.assetGroupBranches = formValue.assetGroupBranches.map(
        (branch: any) => {
          return {
            branchid: branch,
          };
        }
      );
    }
    this.helpers.cleanNullValues(formValue);
    if (this.assetGroup) {
      firstValueFrom(
        this.dataService
          .put(`${apiUrl}/ExtraAndPOS_AssetGroup/UpdateAssetGroup`, formValue, {
            params: { id: this.assetGroup.Id },
          })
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
        .post(`${apiUrl}/ExtraAndPOS_AssetGroup/AddAssetGroup`, formValue)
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
