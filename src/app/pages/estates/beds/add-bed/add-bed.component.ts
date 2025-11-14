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
import { HelpersService } from '@services/helpers.service';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { Component, inject, Input, OnInit } from '@angular/core';
import { bedsApi, branchesApi } from '@constants/api.constant';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { NgxSpinnerService } from 'ngx-spinner';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
  ],
  selector: 'app-add-bed',
  templateUrl: './add-bed.component.html',
})
export class AddBedComponent implements OnInit {
  @Input() unit?: any;
  floors: any[] = [];
  bedForm: FormGroup;
  branches: any[] = [];
  rooms: any[] = [];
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
  spinner = inject(NgxSpinnerService);
  activeDrawer = inject(NgbActiveOffcanvas);

  ngOnInit(): void {
    this.getBranches();
    this.getPageInit();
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

  getPageInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${bedsApi}/RoomComponentInit`).pipe(
        tap((res) => {
          if (res.IsSuccess) {
            this.spinner.hide();
            this.rooms = res.Obj.Rooms;
            this.floors = res.Obj.Floors;
          }
        })
      )
    );
  }

  selectedBranch(ev: any): void {
    if (!ev) return;
    this.bedForm.patchValue({
      branchName: ev?.NameEn ? ev?.NameAr + '-' + ev?.NameEn : ev?.NameAr,
    });
  }

  initForm(): void {
    let id;
    let nameAr;
    let nameEn;
    let branchId;
    let branchName;
    let floorId;
    let roomid;
    if (this.unit) {
      id = this.unit.Id;
      nameAr = this.unit.NameAr;
      nameEn = this.unit.NameEn;
      branchId = this.unit.BranchId || null;
      floorId = this.unit.FloorId || null;
      branchName = this.unit.BranchName;
      roomid = this.unit.Roomid;
    }
    this.bedForm = this.fb.group({
      id: [id],
      nameEn: [nameEn],
      branchId: [branchId, [Validators.required]],
      floorId: [floorId, [Validators.required]],
      branchName: [branchName],
      roomid: [roomid, [Validators.required]],
      nameAr: [nameAr, [Validators.required]],
    });
  }

  submit(): void {
    this.helpers.cleanNullValues(this.bedForm.value);
    this.spinner.show();
    if (this.unit) {
      firstValueFrom(
        this.dataService
          .put(
            `${bedsApi}/UpdateRoomComponent?id=${this.unit.Id}`,
            this.bedForm.value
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
        .post(`${bedsApi}/CreateRoomComponent`, this.bedForm.value)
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
