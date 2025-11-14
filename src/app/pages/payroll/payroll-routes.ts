import { Route } from '@angular/router';
import { PayrollComponent } from './payroll/payroll.component';
import { PayrollDisbursementComponent } from './payroll-disbursement/payroll-disbursement.component';
export const payrollRoutes: Route[] = [
  {
    path: 'payroll',
    component: PayrollComponent,
  },
  { path: 'payrollDisbursement', component: PayrollDisbursementComponent },
];
