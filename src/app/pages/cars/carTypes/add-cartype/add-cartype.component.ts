import { Component, inject, Input, OnInit } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormBuilder, Validators } from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import {  carsApi, CarTypesApi } from '@constants/api.constant';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { ToastService } from '@services/toast-service';
import { NgxSpinnerService } from 'ngx-spinner';
import { firstValueFrom, tap } from 'rxjs';
import { Toast } from '@enums/toast.enum';


@Component({
  selector: 'app-add-cartype',
  standalone: true,
  templateUrl: './add-cartype.component.html',
  imports: [
     TranslateModule,
     ReactiveFormsModule,
     EbtikarInputComponent,
     SubmitButtonComponent,
   ],
})

export class AddCartypeComponent implements OnInit {
  @Input() unit?: any;
  carTypeForm: FormGroup;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);
  activeDrawer = inject(NgbActiveOffcanvas);

  ngOnInit(): void {
    if(!this.unit){
      this.getPageInit();
    }
    this.initForm();
  }


  getPageInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${carsApi}/CarInit`).pipe(
        tap((res) => {
          if (res.IsSuccess) {
            this.carTypeForm.get('no')?.setValue(res.Obj.carTypeNo);
            this.spinner.hide();
          }
        })
      )
    );
  }



  initForm(): void {
    let id;
    let no;
    let nameAr;
    let nameEn;
    let notes;
    if (this.unit) {
      id = this.unit.Id;
      no=this.unit.No;
      nameAr = this.unit.NameAr;
      nameEn = this.unit.NameEn;
     notes = this.unit.Notes;

    }
    this.carTypeForm = this.fb.group({
      id: [id],
      nameAr: [nameAr, [Validators.required]],
      nameEn: [nameEn],
      notes:[notes],
      no:[no]
    });
  }

  submit(): void {
    this.helpers.cleanNullValues(this.carTypeForm.value);
    this.spinner.show();
    if (this.unit) {
      firstValueFrom(
        this.dataService
          .put(
            `${CarTypesApi}/UpdateCarType?id=${this.unit.Id}`,
            this.carTypeForm.value
          )
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.spinner.hide();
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
        .post(`${CarTypesApi}/CreateCarType`, this.carTypeForm.value)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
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
