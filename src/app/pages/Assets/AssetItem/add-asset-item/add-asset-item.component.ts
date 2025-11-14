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
import { apiUrl, assetsApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ToastService } from '@services/toast-service';
import { firstValueFrom, tap } from 'rxjs';

@Component({
  selector: 'app-add-asset-item',
  standalone: true,
  imports: [
    EbtikarInputComponent,
    EbtikarSelectComponent,
    SubmitButtonComponent,
    TranslateModule,
    ReactiveFormsModule,
  ],
  templateUrl: './add-asset-item.component.html',
})
export class AddAssetItemComponent implements OnInit {
  @Input() assetItem: any;
  assetForm: FormGroup;
  assetsGroups: FormGroup;

  helpers = inject(HelpersService);
  activeDrawer = inject(NgbActiveOffcanvas);
  fb = inject(FormBuilder);
  dataService = inject(DataService);
  toast = inject(ToastService);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    this.getAssetsGroups();
    this.initForm();
    this.getAssetCode();
  }

  getAssetCode(): void {
    firstValueFrom(
      this.dataService.get(`${apiUrl}/ExtraAndPOS_AssetGroup/AssetInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess && !this.assetItem) {
            this.assetForm.patchValue({ code: `${res.Obj?.ItemCode}` });
          }
        })
      )
    );
  }

  getAssetsGroups(): void {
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
    let nameAr;
    let code;
    let buyDate;
    let bookValue;
    let depreciableValue;
    let depreciationStartDate;
    let depreciationPeriod;
    let depreciationRatio;
    let groupId;
    if (this.assetItem) {
      id = this.assetItem.Id;
      nameAr = this.assetItem.NameAr;
      code = this.assetItem.Code;
      buyDate = new Date(this.assetItem.BuyDate);
      bookValue = this.assetItem.BookValue;
      depreciableValue = this.assetItem.DepreciableValue;
      depreciationStartDate = new Date(this.assetItem.DepreciationStartDate);
      depreciationPeriod = this.assetItem.DepreciationPeriod;
      depreciationRatio = this.assetItem.DepreciationRatio;
      groupId = this.assetItem.GroupId;
    }
    this.assetForm = this.fb.group({
      id: [id],
      nameAr: [nameAr, [Validators.required]],
      code: [code],
      buyDate: [buyDate],
      bookValue: [bookValue],
      depreciableValue: [depreciableValue],
      depreciationStartDate: [depreciationStartDate],
      depreciationPeriod: [depreciationPeriod],
      depreciationRatio: [depreciationRatio],
      groupId: [groupId, [Validators.required]],
    });
  }

  submit(): void {
    this.loadingService.start();
    let formValue = {
      ...this.assetForm.value,
      buyDate: this.helpers.formatDate(this.assetForm.value.buyDate),
      depreciationStartDate: this.helpers.formatDate(
        this.assetForm.value.depreciationStartDate
      ),
    };

    this.helpers.cleanNullValues(formValue);
    if (this.assetItem) {
      firstValueFrom(
        this.dataService.put(`${assetsApi}/UpdateAssetItem`, formValue).pipe(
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
      this.dataService.post(`${assetsApi}/CreateAssetItem`, formValue).pipe(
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
