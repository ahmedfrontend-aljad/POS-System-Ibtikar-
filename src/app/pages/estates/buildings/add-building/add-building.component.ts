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
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { Component, inject, Input, OnInit } from '@angular/core';
import { branchesApi, buildingsApi } from '@constants/api.constant';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { CommonModule } from '@angular/common';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    SubmitButtonComponent,
    CommonModule,
  ],
  selector: 'app-add-building',
  templateUrl: './add-building.component.html',
})
export class AddBuildingComponent implements OnInit {
  @Input() building?: any;
  buildingForm: FormGroup;
  branches: any[] = [];

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  activeDrawer = inject(NgbActiveOffcanvas);

  ngOnInit(): void {
    this.getBranches();
    this.initForm();
  }

  getBranches(): void {
    firstValueFrom(
      this.dataService.get(`${branchesApi}/GetAllForDropDown`).pipe(
        tap((res) => {
          this.branches = res;
        })
      )
    );
  }

  selectedBranch(ev: any): void {
    if (!ev) return;
    this.buildingForm.patchValue({
      branchName: ev?.NameEn ? ev?.NameAr + '-' + ev?.NameEn : ev?.NameAr,
    });
  }

  initForm(): void {
    let id;
    let city;
    let notes;
    let state;
    let nameAr;
    let nameEn;
    let address;
    let branchId;
    let branchName;
    let description;
    let floorsCount = 0;
    let roomsCount = 0;
    let autoGenerate = false;
    if (this.building) {
      id = this.building.Id;
      city = this.building.City;
      state = this.building.State;
      notes = this.building.Notes;
      nameAr = this.building.NameAr;
      nameEn = this.building.NameEn;
      address = this.building.Address;
      branchId = this.building.BranchId || null;
      branchName = this.building.BranchName;
      roomsCount = this.building.RoomsCount;
      description = this.building.Description;
      floorsCount = this.building.FloorsCount;
      autoGenerate = this.building.AutoGenerate;
    }
    this.buildingForm = this.fb.group({
      id: [id],
      city: [city],
      state: [state],
      notes: [notes],
      nameEn: [nameEn],
      address: [address],
      branchId: [branchId],
      branchName: [branchName],
      roomsCount: [roomsCount],
      description: [description],
      floorsCount: [floorsCount],
      autoGenerate: [autoGenerate],
      nameAr: [nameAr, [Validators.required]],
    });
  }

  submit(): void {
    this.helpers.cleanNullValues(this.buildingForm.value);
    this.loadingService.start();
    if (this.building) {
      firstValueFrom(
        this.dataService
          .put(
            `${buildingsApi}/UpdateBuilding?id=${this.building.Id}`,
            this.buildingForm.value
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
        .post(`${buildingsApi}/CreateBuilding`, this.buildingForm.value)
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
