import { Route } from '@angular/router';
import { StoreComponent } from './store/store.component';
import { StoreItemDetailsComponent } from './store-item-details/store-item-details.component';
import { StoreLoginComponent } from './store-login/store-login.component';
import { StoreRegisterComponent } from './store-register/store-register.component';
import { ShoppingCartComponent } from './shopping-cart/shopping-cart.component';

export const storeRoutes: Route[] = [
  {
    path: '',
    component: StoreComponent,
  },{
    path: 'store-item-details',
    component: StoreItemDetailsComponent,
  },{
    path: 'cart',
    component: ShoppingCartComponent,
  }


];