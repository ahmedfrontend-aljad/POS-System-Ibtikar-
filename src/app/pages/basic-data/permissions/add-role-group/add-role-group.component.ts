import {
  FormGroup,
  Validators,
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { Toast } from '@enums/toast.enum';
import { firstValueFrom, tap } from 'rxjs';
import { TableModule } from 'primeng/table';
import { CommonModule } from '@angular/common';
import { apiUrl } from '@constants/api.constant';
import { CheckboxModule } from 'primeng/checkbox';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { TreeTableModule } from 'primeng/treetable';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { Component, inject, OnInit } from '@angular/core';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { PermissionsActionsComponent } from '../permissions-actions/permissions-actions.component';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'app-add-role-group',
  templateUrl: './add-role-group.component.html',
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    CommonModule,
    RouterModule,
    CheckboxModule,
    InlineSVGModule,
    TreeTableModule,
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
  ],
})
export class AddRoleGroupComponent implements OnInit {
  roleGroup: any;
  allScreens: any[] = [];
  roleGroupForm: FormGroup;
  selectedScreens: any[] = [];
  selectionKeys = {};
  screenTypes: any[] = [
    { label: 'mainMenu', value: 0 },
    { label: 'subMenu', value: 1 },
    { label: 'screen', value: 2 },
  ];

  router = inject(Router);
  fb = inject(FormBuilder);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  modal = inject(NgbModal);

  ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        tap((res) => {
          if (res?.roleGroup?.IsSuccess) {
            this.roleGroup = res?.roleGroup?.Obj;
            this.allScreens = this.flattenItems(res?.roleGroup.Obj.Screens);
          }
          if (res?.permissions?.IsSuccess) {
            this.allScreens = this.flattenItems(res.permissions.Obj.screenData);
          }
          this.selectedScreens = [...this.allScreens];
        })
      )
    );
    this.initForm();
  }

  initForm(): void {
    let nameAr;

    if (this.roleGroup) {
      console.log(this.roleGroup);
      nameAr = this.roleGroup.NameAr;
    }

    this.roleGroupForm = this.fb.group({
      nameAr: [nameAr, [Validators.required]],
    });
  }

  getScreenType(value: number): string {
    return this.screenTypes.find((obj) => obj.value == value)?.label;
  }

  changeStatus(obj: any, ev: any): void {
    let index = this.selectedScreens.findIndex(
      (screen) => screen.Screen === obj.Screen
    );
    this.selectedScreens[index].Allow = ev.target.checked ? true : false;
    this.selectedScreens.forEach((screen) => {
      if (screen.ParentNo === obj.No) {
        let ChildrenOfChild = this.selectedScreens.filter(
          (el) => screen.No == el.ParentNo
        );
        ChildrenOfChild.forEach((child) => {
          child.Allow = ev.target.checked ? true : false;
        });
        screen.Allow = ev.target.checked ? true : false;
      }
    });
  }

  flattenItems(data: any[]): any[] {
    const result: any[] = [];
    const flattenRecursive = (parent: any) => {
      const { Children, ...parentProps } = parent;
      result.push(parentProps);
      if (Children) {
        for (const child of Children) {
          flattenRecursive(child);
        }
      }
    };
    for (const parent of data) {
      flattenRecursive(parent);
    }
    return result;
  }

  showPermissionsActions(id: number): void {
    const modalRef = this.modal.open(PermissionsActionsComponent, {
      windowClass: 'lg',
    });
    modalRef.componentInstance.id = id;
    modalRef.result.then((res) => {
      if (res) {
      }
    });
  }

  submit(): void {
    this.loadingService.start();
    let formValue = {
      ...this.roleGroupForm.value,
      permissionRoleScreenDtos: this.selectedScreens.map((obj) => {
        return {
          id: obj.Id || null,
          branchId: obj.BranchId || null,
          nameAr: obj.NameAr,
          permissionRoleGroupId: obj.PermissinRoleGroupId || null,
          screen: obj.Screen,
          no: obj.No,
          parentNo: obj.ParentNo,
          screen_Type: obj.ScreenType,
          allow: obj.Allow,
          permissionViewActionTypes: [],
        };
      }),
    };
    this.helpers.cleanNullValues(formValue);
    if (this.roleGroup) {
      firstValueFrom(
        this.dataService
          .post(`${apiUrl}/PermissionRoleGroupNew/UpdateScreens`, [
            ...formValue.permissionRoleScreenDtos,
          ])
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, {
                  classname: Toast.success,
                });
                this.router.navigate(['/permissions']);
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/PermissionRoleGroupNew/AddRoleGroup`, formValue)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, {
                classname: Toast.success,
              });
              this.router.navigate(['/permissions']);
            }
          })
        )
    );
  }
}
