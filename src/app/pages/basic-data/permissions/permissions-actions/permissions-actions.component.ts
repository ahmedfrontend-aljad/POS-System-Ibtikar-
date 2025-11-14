import { NgFor } from '@angular/common';
import { Component, inject, Input, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { apiUrl } from '@constants/api.constant';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { firstValueFrom, tap } from 'rxjs';

@Component({
  selector: 'app-permissions-actions',
  templateUrl: './permissions-actions.component.html',
  standalone: true,
  imports: [FormsModule, TranslateModule, ReactiveFormsModule],
})
export class PermissionsActionsComponent implements OnInit {
  @Input() id: number;
  actionForm: FormGroup;

  modal = inject(NgbActiveModal);
  dataService = inject(DataService);
  fb = inject(FormBuilder);
  actionsValues: any;

  ngOnInit() {
    if (this.id) {
      firstValueFrom(
        this.dataService
          .get(
            `${apiUrl}/PermissionRoleGroupNew/GetScreenViewAction?id=${this.id}`
          )
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.actionsValues = res.Obj;
                this.initForm();
              }
            })
          )
      );
    }
    this.initForm();
  }

  initForm() {
    let add = true;
    let edit = true;
    let remove = true;
    let view = true;
    let viewAll = true;
    let print = true;
    if (this.id) {
      console.log(this.actionsValues);

      // add = true;
      // edit = true;
      // remove = true;
      // view = true;
      // viewAll = true;
      // print = true;
    }

    this.actionForm = this.fb.group({
      add: [add],
      edit: [edit],
      remove: [remove],
      view: [view],
      viewAll: [viewAll],
      print: [print],
    });
  }

  savePermissions(modal: any) {
    console.log(modal);
  }
}
