import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Toast } from '@enums/toast.enum';
import { firstValueFrom, tap } from 'rxjs';
import { DataService } from '@services/data.service';
import { TranslateModule } from '@ngx-translate/core';
import { ToastService } from '@services/toast-service';
import { LoadingService } from '@services/loading.service';
import { HelpersService } from '@services/helpers.service';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { Component, inject, Input, OnInit } from '@angular/core';
import {
  branchesApi,
  floorsApi,
  generalLookupsApi,
  roomsApi,
} from '@constants/api.constant';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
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
  selector: 'app-add-room',
  templateUrl: './add-room.component.html',
})
export class AddRoomComponent implements OnInit {
  floors: any[] = [];
  @Input() unit?: any;
  roomForm: FormGroup;
  branches: any[] = [];
  costCenters: any[] = [];
  statusList = [
    { name: 'available', value: 1 },
    { name: 'notAvailable', value: 2 },
  ];
  unitTypes = [
    {
      name: 'room',
      value: 1,
    },
    {
      name: 'suite',
      value: 2,
    },
  ];
  roomCapacityList = [
    {
      name: 'singleRoom',
      value: 1,
    },
    {
      name: 'doubleRoom',
      value: 2,
    },
    {
      name: 'tripleRoom',
      value: 3,
    },
    {
      name: 'quadRoom',
      value: 4,
    },
  ];

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  activeDrawer = inject(NgbActiveOffcanvas);

  ngOnInit(): void {
    this.getBranches();
    this.getCostCenters();
    this.getFloors();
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

  getCostCenters(): void {
    firstValueFrom(
      this.dataService.get(`${generalLookupsApi}/GetCostCenter`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.costCenters = res.Obj;
          }
        })
      )
    );
  }

  getFloors(): void {
    firstValueFrom(
      this.dataService.get(`${floorsApi}/GetAllFloor`).pipe(
        tap((res) => {
          if (res.IsSuccess) {
            this.floors = res.Obj;
          }
        })
      )
    );
  }

  selectedBranch(ev: any): void {
    if (!ev) return;
    this.roomForm.patchValue({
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
    let capacity = 0;
    let statues = 1;
    let floorId;
    let roomNumber;
    let roomType;
    let roomCapacity;
    let costCenterId;
    let costCenterName;
    let isVat = false;
    let vat = 0;
    if (this.unit) {
      id = this.unit.Id;
      notes = this.unit.Notes;
      nameAr = this.unit.NameAr;
      nameEn = this.unit.NameEn;
      branchId = this.unit.BranchId || null;
      floorId = this.unit.FloorId || null;
      branchName = this.unit.BranchName;
      description = this.unit.Description;
      capacity = this.unit.Capacity;
      statues = this.unit.Statues;
      roomNumber = this.unit.RoomNumber;
      roomType = this.unit.RoomType;
      roomCapacity = this.unit.RoomCapacity;
      costCenterId = this.unit?.CostCenterId;
      costCenterName = this.unit?.CostCenterName;
      isVat = this.unit?.IsVat;
      vat = this.unit?.Vat;
    }
    this.roomForm = this.fb.group({
      vat: [vat],
      isVat: [isVat, [Validators.required]],
      id: [id],
      notes: [notes],
      nameEn: [nameEn],
      branchId: [branchId],
      floorId: [floorId, [Validators.required]],
      branchName: [branchName],
      description: [description],
      capacity: [capacity],
      statues: [statues],
      roomNumber: [roomNumber],
      roomCapacity: [roomCapacity],
      costCenterId: [costCenterId],
      costCenterName: [costCenterName],
      roomType: [roomType, [Validators.required]],
      nameAr: [nameAr, [Validators.required]],
    });
  }

  changeIsVat(ev: any): void {
    let isChecked = ev.target.checked;
    this.roomForm.patchValue({ vat: isChecked ? 15 : 0 });
  }

  selectCapacity(ev: any): void {
    if (!ev) return;
    this.roomForm.patchValue({ capacity: ev.value });
  }

  submit(): void {
    this.helpers.cleanNullValues(this.roomForm.value);
    this.loadingService.start();
    if (this.unit) {
      firstValueFrom(
        this.dataService
          .put(`${roomsApi}/UpdateRoom?id=${this.unit.Id}`, this.roomForm.value)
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
      this.dataService.post(`${roomsApi}/CreateRoom`, this.roomForm.value).pipe(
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
