import { CommonModule } from '@angular/common';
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
import { branchesApi, buildingsApi, floorsApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ToastService } from '@services/toast-service';
import { firstValueFrom, tap } from 'rxjs';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
    CommonModule,
  ],
  selector: 'app-add-floor',
  templateUrl: './add-floor.component.html',
})
export class AddFloorComponent implements OnInit {
  @Input() floor?: any;
  floorForm: FormGroup;
  branches: any[] = [];
  buildings: any[] = [];

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  activeDrawer = inject(NgbActiveOffcanvas);

  ngOnInit(): void {
    this.getBranches();
    this.getBuildings();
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

  getBuildings(): void {
    firstValueFrom(
      this.dataService.get(`${buildingsApi}/GetAllBuilding`).pipe(
        tap((res) => {
          if (res.IsSuccess) {
            this.buildings = res.Obj;
          }
        })
      )
    );
  }

  selectedBranch(ev: any): void {
    if (!ev) return;
    this.floorForm.patchValue({
      branchName: ev?.NameEn ? ev?.NameAr + '-' + ev?.NameEn : ev?.NameAr,
    });
  }

  initForm(): void {
    let id;
    let notes;
    let nameAr;
    let nameEn;
    let branchId;
    let branchName;
    let description;
    let floorNumber = 0;
    let roomsCount = 0;
    let buildingId;
    let autoGenerate = false;
    if (this.floor) {
      id = this.floor.Id;
      notes = this.floor.Notes;
      nameAr = this.floor.NameAr;
      nameEn = this.floor.NameEn;
      branchId = this.floor.BranchId || null;
      buildingId = this.floor.BuildingId || null;
      branchName = this.floor.BranchName;
      roomsCount = this.floor.RoomsCount;
      description = this.floor.Description;
      floorNumber = this.floor.FloorNumber;
    }
    this.floorForm = this.fb.group({
      id: [id],
      notes: [notes],
      nameEn: [nameEn],
      branchId: [branchId],
      branchName: [branchName],
      roomsCount: [roomsCount],
      description: [description],
      floorNumber: [floorNumber],
      autoGenerate: [autoGenerate],
      nameAr: [nameAr, [Validators.required]],
      buildingId: [buildingId, [Validators.required]],
    });
  }

  selectedBuilding(ev: any) {
    if (!ev) null;
    this.floorForm.patchValue({
      roomsCount: ev?.RoomsCount,
      description: ev?.Description,
    });
  }

  

  submit(): void {
    this.helpers.cleanNullValues(this.floorForm.value);
    this.loadingService.start();
    if (this.floor) {
      firstValueFrom(
        this.dataService
          .put(
            `${floorsApi}/UpdateFloor?id=${this.floor.Id}`,
            this.floorForm.value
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
        .post(`${floorsApi}/CreateFloor`, this.floorForm.value)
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
