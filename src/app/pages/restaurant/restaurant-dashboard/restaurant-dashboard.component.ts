import { ActivatedRoute, Router } from '@angular/router';
import { tablesApi } from '@constants/api.constant';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { LoadingService } from '@services/loading.service';
import { HelpersService } from '@services/helpers.service';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { CustomTableService } from '@services/custom-table.service';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import {RouterModule} from '@angular/router';

@Component({
  selector: 'app-restaurant-dashboard',
  standalone: true,
  imports: [CommonModule,TranslateModule,RouterModule],
  templateUrl: './restaurant-dashboard.component.html',
  styleUrl: './restaurant-dashboard.component.scss'
})
export class RestaurantDashboardComponent  implements OnInit {
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  router = inject(Router);
  loadingService = inject(LoadingService);
  tableService = inject(CustomTableService);
  translate = inject(TranslateService);
  sections :any[] =[];
  ngOnInit(): void {
    this.getData();
  }
  getData(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${tablesApi}/GetTablesBySections`).pipe(
        tap(async (res) => {
          if (res.IsSuccess) {
            this.sections = res.Obj.sectionsWithTables;
            this.loadingService.stop();
          }
        })
      )
    );
  }
  openInvoice(tableId: number) {

  this.loadingService.start();
  firstValueFrom(
    this.dataService.get(`${tablesApi}/CheckTableStatus?tableId=${tableId}`).pipe(
      tap(async (res) => {
        if (res.IsSuccess) {
          this.loadingService.stop();
          if(res.Obj==true){
const routePath = ['/pos/add-restaurant-invoice', tableId, 1]
this.router.navigate(routePath);
          }else{
            const routePath = ['/pos/inv', res.Obj.Id]
this.router.navigate(routePath);
          }
        }
      })
    )
  );
    }
}
