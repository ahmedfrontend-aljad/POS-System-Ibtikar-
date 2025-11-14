import {
  FormGroup,
  Validators,
  FormBuilder,
  ReactiveFormsModule,
} from '@angular/forms';
import { Toast } from '@enums/toast.enum';
import { firstValueFrom, tap } from 'rxjs';
import { DataService } from '@services/data.service';
import { TranslateModule } from '@ngx-translate/core';
import { ToastService } from '@services/toast-service';
import { clientsGroupsApi } from '@constants/api.constant';
import { LoadingService } from '@services/loading.service';
import { HelpersService } from '@services/helpers.service';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { Component, inject, Input, OnInit } from '@angular/core';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
  ],
  selector: 'app-add-client-group',
  templateUrl: './add-client-group.component.html',
})
export class AddClientGroupComponent implements OnInit {
  @Input() clientGroup: any;
  clientGroupsInit: any;
  clientGroupForm: FormGroup;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  activeDrawer = inject(NgbActiveOffcanvas);

  ngOnInit(): void {
    this.initForm();
    this.getClientGroupInit();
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
    let pricePolicyId;
    let pricePolicyName;
    let notes;
    if (this.clientGroup) {
      id = this.clientGroup.Id;
      branchId = this.clientGroup.BranchId;
      nameAr = this.clientGroup.NameAr;
      nameEn = this.clientGroup.NameEn;
      groupCode = this.clientGroup.GroupCode;
      parentId = this.clientGroup.ParentId || null;
      parentName = this.clientGroup.ParentName;
      parentCode = this.clientGroup.ParentCode;
      pricePolicyId = this.clientGroup.PricePolicyId || null;
      pricePolicyName = this.clientGroup.PricePolicyName;
      notes = this.clientGroup.Notes;
    }
    this.clientGroupForm = this.fb.group({
      id: [id],
      branchId: [branchId],
      nameAr: [nameAr, [Validators.required]],
      nameEn: [nameEn],
      groupCode: [groupCode],
      parentId: [parentId],
      parentName: [parentName],
      parentCode: [parentCode],
      pricePolicyId: [pricePolicyId],
      pricePolicyName: [pricePolicyName],
      notes: [notes],
    });
  }

  getClientGroupInit(): void {
    firstValueFrom(
      this.dataService.get(`${clientsGroupsApi}/ClientGroupInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.clientGroupsInit = res.Obj;
            if (!this.clientGroup) {
              this.clientGroupForm.patchValue({
                groupCode: `${this.clientGroupsInit.docNo}`,
              });
            }
          }
        })
      )
    );
  }

  selectClientGroup(ev: any): void {
    this.clientGroupForm.patchValue({
      parentName: ev?.NameAr || null,
      parentCode: ev?.GroupCode || null,
    });
  }

  selectPricePolicy(ev: any): void {
    this.clientGroupForm.patchValue({
      pricePolicyName: ev?.PricePolicyName || null,
    });
  }

  submit(): void {
    this.helpers.cleanNullValues(this.clientGroupForm.value);
    this.loadingService.start();
    if (this.clientGroup) {
      firstValueFrom(
        this.dataService
          .put(
            `${clientsGroupsApi}/UpdateClientGroupManagment`,
            this.clientGroupForm.value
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
          `${clientsGroupsApi}/CreateClientGroupManagment`,
          this.clientGroupForm.value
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
