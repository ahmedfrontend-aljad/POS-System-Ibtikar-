import { Toast } from '@enums/toast.enum';
import { firstValueFrom, tap } from 'rxjs';
import { apiUrl, storesApi } from '@constants/api.constant';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { Component, inject, Input, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';

@Component({
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslateModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    SubmitButtonComponent,
  ],
  selector: 'app-add-store',
  templateUrl: './add-store.component.html',
})
export class AddStoreComponent implements OnInit {
  @Input() store: any;
  storeForm: FormGroup;
  initData: any;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  activeDrawer = inject(NgbActiveOffcanvas);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    this.initForm();
    this.getStoreInfo();
  }

  getStoreInfo(): void {
    firstValueFrom(
      this.dataService.get(`${storesApi}/StoresInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.initData = res.Obj;
          }
        })
      )
    );
  }

  selectedBranch(ev: any): void {
    if (!ev) return;
    this.storeForm.patchValue({ branchName: ev.NameAr });
  }

  initForm(): void {
    let id;
    let nameAr;
    let nameEn;
    let notes;
    let branchId;
    let branchName;
    if (this.store) {
      id = this.store.Id;
      nameAr = this.store.NameAr;
      nameEn = this.store.NameEn;
      branchId = this.store.BranchId;
      branchName = this.store.BranchName;
      notes = this.store.Notes;
    }
    this.storeForm = this.fb.group({
      id: [id],
      notes: [notes],
      nameEn: [nameEn],
      branchId: [branchId],
      branchName: [branchName],
      nameAr: [nameAr, [Validators.required]],
    });
  }

  submit(): void {
    this.helpers.cleanNullValues(this.storeForm.value);
    this.loadingService.start();
    if (this.store) {
      firstValueFrom(
        this.dataService
          .put(`${storesApi}/UpdateStorge`, this.storeForm.value)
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
        .post(`${storesApi}/CreateStorage`, this.storeForm.value)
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
