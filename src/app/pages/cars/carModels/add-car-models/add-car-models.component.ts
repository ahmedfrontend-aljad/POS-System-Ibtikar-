import { Component, inject, Input, OnInit } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormBuilder, Validators } from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { CarModelApi, carsApi } from '@constants/api.constant';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { ToastService } from '@services/toast-service';
import { Toast } from '@enums/toast.enum';
import { NgxSpinnerService } from 'ngx-spinner';
import { firstValueFrom, tap } from 'rxjs';

@Component({
  selector: 'app-add-car-models',
  standalone: true,
  templateUrl: './add-car-models.component.html',
    imports: [
       TranslateModule,
       ReactiveFormsModule,
       EbtikarInputComponent,
       SubmitButtonComponent,
     ],
})

export class AddCarModelsComponent implements OnInit {
  @Input() unit?: any;
  carModelForm: FormGroup;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);
  activeDrawer = inject(NgbActiveOffcanvas);

  ngOnInit(): void {
    this.getPageInit();
    this.initForm();
  }


  getPageInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${carsApi}/CarInit`).pipe(
        tap((res) => {
          if (res.IsSuccess) {
            console.log(res);
            this.carModelForm.get('no')?.setValue(res.Obj.carModleNo);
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
    this.carModelForm = this.fb.group({
      id: [id],
      nameAr: [nameAr, [Validators.required]],
      nameEn: [nameEn],
      notes:[notes],
      no:[no]
    });
  }

  submit(): void {
    this.helpers.cleanNullValues(this.carModelForm.value);
    this.spinner.show();
    if (this.unit) {
      firstValueFrom(
        this.dataService
          .put(
            `${CarModelApi}/UpdateCarModel?id=${this.unit.Id}`,
            this.carModelForm.value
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
        .post(`${CarModelApi}/CreateCarModel`, this.carModelForm.value)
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