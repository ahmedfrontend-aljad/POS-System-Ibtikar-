import { Component } from '@angular/core';
import { NgbNavModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { ApplicationsUnderProcedureComponent } from '../applications-under-procedure/applications-under-procedure.component';
import { ApprovedApplicationsComponent } from '../approved-applications/approved-applications.component';
import { RejectedApplicationsComponent } from '../rejected-applications/rejected-applications.component';
import { RouterModule } from '@angular/router';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    NgbNavModule,
    RouterModule,
    ApplicationsUnderProcedureComponent,
    ApprovedApplicationsComponent,
    RejectedApplicationsComponent,
  ],
  selector: 'app-all-applications',
  templateUrl: './all-applications.component.html',
})
export class AllApplicationsComponent {}
