import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { apiUrl } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { ToastService } from '@services/toast-service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgxSpinnerService } from 'ngx-spinner';
import { firstValueFrom, map, tap } from 'rxjs';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { LoadingService } from '@services/loading.service';

@Component({
  selector: 'app-add-guide',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    SubmitButtonComponent,
    TranslateModule,
    RouterModule,
    InlineSVGModule,
    CommonModule,
  ],
  templateUrl: './add-guide.component.html',
})
export class AddGuideComponent implements OnInit {
  accountGuide: any;
  accountsGuideForm: FormGroup;
  customParentAccounts: any[] = [];
  parentAccountApi = `${apiUrl}/XtraAndPOS_Global/AccTreeParentTerm`;
  router = inject(Router);
  route = inject(ActivatedRoute);
  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  spinner = inject(NgxSpinnerService);
  translate = inject(TranslateService);
  modal = inject(NgbModal);
  isParentAccountSelected = false;

  EndAccountData: any[] = [
    { id: 1, name: 'قائمه دخل' },
    { id: 2, name: 'ميزانيه عموميه' },
  ];

  ngOnInit(): void {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.accountGuide),
        tap((res) => {
          if (res?.IsSuccess) {
            this.accountGuide = res.Obj.accTree;
            this.initForm();
            this.customParentAccounts.push({
              Id: this.accountGuide.ParentId,
              NameAr: this.accountGuide.ParentName,
              NameEn: this.accountGuide.ParentName,
            });
            return;
          }
          this.initForm();
        })
      )
    );
    this.getAccountsInit();
  }

  getAccountsInit(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_AccountsNew/AccountsInit`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              if (!this.accountGuide) {
                this.accountsGuideForm.patchValue({
                  accCode: `${res.Obj.newAccCode}`,
                });
              }
            }
          })
        )
    );
  }

  initForm(): void {
    let id;
    let nameAr;
    let nameEn;
    let accClass = 1;
    let accCodeManual;
    let parentCode;
    let parentName;
    let parentId;
    let accCode;
    let notes;
    let endAcc;

    if (this.accountGuide) {
      id = this.accountGuide.Id;
      nameAr = this.accountGuide.NameAr;
      nameEn = this.accountGuide.NameEn;
      accClass = this.accountGuide.AccClass;
      accCodeManual = this.accountGuide.AccCodeManual;
      parentCode = this.accountGuide.ParentCode;
      parentName = this.accountGuide.ParentName;
      parentId = this.accountGuide.ParentId || null;
      accCode = this.accountGuide.AccCode;
      notes = this.accountGuide.Notes;
      endAcc = this.accountGuide.EndAcc;
    }
    this.accountsGuideForm = this.fb.group({
      id: [id],
      nameAr: [nameAr],
      nameEn: [nameEn],
      accClass: [accClass],
      accCodeManual: [accCodeManual],
      parentCode: [parentCode],
      parentName: [parentName],
      parentId: [parentId],
      accCode: [accCode],
      notes: [notes],
      endAcc: [endAcc],
    });
  }

  selectParentAccount(ev: any): void {
    this.isParentAccountSelected = ev != null;
    if (ev && this.accountGuide?.AccCode == ev?.AccCode) {
      this.toast.show('parentChildError', { classname: Toast.error });
      return;
    }
    if (ev) {
      this.spinner.show();
      this.accountsGuideForm.patchValue({
        parentName: ev?.NameAr || ev?.NameEn,
        parentCode: ev?.AccCode,
      });
      if (ev?.AccCode == '00') {
        firstValueFrom(
          this.dataService
            .get(`${apiUrl}/ExtraAndPOS_AccTree/GetPrimaryCode`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.accountsGuideForm.patchValue({
                    accClass: 1,
                    accCode: res.Obj?.AccCode,
                    accCodeManual: res.Obj?.AccCode,
                  });
                }
              })
            )
        );
      }
      if (ev?.AccCode != '00' && ev?.AccCode != '0') {
        firstValueFrom(
          this.dataService
            .get(`${apiUrl}/ExtraAndPOS_AccTree/GetSubCode`, {
              params: {
                AccParent: ev?.AccCode,
                AccClass: 3,
              },
            })
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.accountsGuideForm.patchValue({
                    accClass: 3,
                    accCode: res.Obj?.AccCode,
                    accCodeManual: res.Obj?.AccCode,
                  });
                }
              })
            )
        );
      }
    }
  }

  submit(): void {
    // console.log(this.accountsGuideForm.value);
    this.loadingService.start();
    if (this.accountGuide) {
      firstValueFrom(
        this.dataService
          .post(
            `${apiUrl}/XtraAndPos_AccountsNew/Update`,
            this.accountsGuideForm.value
          )
          .pipe(
            tap((res) => {
              if (res.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/accounts-guide');
              }
            })
          )
      );
      return;
    }
    delete this.accountsGuideForm.value.id;
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_AccountsNew/Create`,
          this.accountsGuideForm.value
        )
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, {
                classname: Toast.success,
              });
              this.router.navigateByUrl('/accounts-guide');
            }
          })
        )
    );
  }
}
