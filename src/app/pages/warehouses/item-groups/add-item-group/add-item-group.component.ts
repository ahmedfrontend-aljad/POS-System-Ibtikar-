import { Component, inject, Input, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { apiUrl, branchesApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { ToastService } from '@services/toast-service';
import { NgxSpinnerService } from 'ngx-spinner';
import { firstValueFrom, tap } from 'rxjs';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { LoadingService } from '@services/loading.service';

@Component({
  selector: 'app-add-item-group',
  standalone: true,
  imports: [
    EbtikarInputComponent,
    EbtikarSelectComponent,
    SubmitButtonComponent,
    TranslateModule,
    ReactiveFormsModule,
  ],
  templateUrl: './add-item-group.component.html',
})
export class AddItemGroupComponent implements OnInit {
  @Input() itemGroup: any;
  itemGroupForm: FormGroup;
  itemGroups: any;
  branches: any[] = [];
  GroupType = [
    { name: 'pos', value: 1 },
    { name: 'accounting', value: 2 },
    { name: 'all', value: 3 },
  ];
  itemTypes = [
    { name: 'myStore', value: 1 },
    { name: 'myService', value: 2 },
  ];

  helpers = inject(HelpersService);
  activeDrawer = inject(NgbActiveOffcanvas);
  fb = inject(FormBuilder);
  dataService = inject(DataService);
  toast = inject(ToastService);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    this.getItemsGroups();
    this.getBranches();
    this.initForm();
    this.getItemGroupNo();
  }

  getItemGroupNo(): void {
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPos_ItemsNew/ItemsInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess && !this.itemGroup) {
            this.itemGroupForm.patchValue({ no: res.Obj?.ItemGroupNo });
            this.itemGroupForm.patchValue({ code: `${res.Obj?.ItemGroupNo}` });
          }
        })
      )
    );
  }

  getBranches(): void {
    firstValueFrom(
      this.dataService.get(`${branchesApi}/GetAllForDropDown`).pipe(
        tap((res) => {
          this.branches = res;
          this.branches.forEach((el: any) => {
            el['selectAllGroup'] = 'selectAllGroup';
            el['selected'] = false;
          });
        })
      )
    );
  }

  getItemsGroups(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_ItemsGroupNew/GetItemGroupForDropDown`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.itemGroups = res.Obj;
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
    let parentCode;
    let parentId;
    let itemGroupImage;
    let isParent = false;
    let discRate;
    let isNegativeSelling = false;
    let type = 3;
    let itemGroupBranches;
    let no = 0;
    let itemGroupType;
    if (this.itemGroup) {
      no = this.itemGroup.No;
      id = this.itemGroup.Id;
      branchId = this.itemGroup.BranchId;
      branchName = this.itemGroup.branchName;
      nameAr = this.itemGroup.NameAr;
      nameEn = this.itemGroup.NameEn;
      notes = this.itemGroup.Notes;
      level = this.itemGroup.Level;
      code = this.itemGroup.Code;
      parentCode = this.itemGroup.ParentCode;
      parentId = this.itemGroup.ParentId || null;
      itemGroupImage = this.itemGroup.itemGroupImage;
      isParent = this.itemGroup.IsParent;
      discRate = this.itemGroup.DiscRate;
      isNegativeSelling = this.itemGroup.IsNegativeSelling;
      type = this.itemGroup.Type || null;
      itemGroupType = this.itemGroup.ItemGroupType;
      itemGroupBranches = this.itemGroup.ItemGroupBranches.map(
        (obj: any) => obj.BranchId
      );
    }
    this.itemGroupForm = this.fb.group({
      no: [no],
      id: [id],
      branchId: [branchId],
      branchName: [branchName],
      nameAr: [nameAr, [Validators.required]],
      nameEn: [nameEn],
      notes: [notes],
      level: [level],
      discRate: [discRate],
      code: [code],
      parentCode: [parentCode],
      parentId: [parentId],
      itemGroupImage: [itemGroupImage],
      isParent: [isParent],
      isNegativeSelling: [isNegativeSelling],
      type: [type],
      itemGroupBranches: [itemGroupBranches],
      itemGroupType: [itemGroupType],
    });
  }

  selectedItemGroup(ev: any) {
    this.itemGroupForm.patchValue({
      parentCode: ev?.code,
    });
  }

  submit(): void {
    this.loadingService.start();
    let formValue = { ...this.itemGroupForm.value };
    if (formValue?.itemGroupBranches?.length) {
      formValue.itemGroupBranches = formValue.itemGroupBranches.map(
        (branch: any) => {
          return {
            branchid: branch,
          };
        }
      );
    }
    this.helpers.cleanNullValues(formValue);
    if (this.itemGroup) {
      firstValueFrom(
        this.dataService
          .put(
            `${apiUrl}/XtraAndPos_ItemsGroupNew/UpdateItemGroup`,
            formValue,
            {
              params: { id: this.itemGroup.Id },
            }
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
        .post(`${apiUrl}/XtraAndPos_ItemsGroupNew/CreateItemGroup`, formValue)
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
