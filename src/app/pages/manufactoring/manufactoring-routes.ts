import { Route } from "@angular/router";
import { ModelManufactoringComponent } from "./model-manufactoring/model-manufactoring.component";
import { ModelManufactoringListComponent } from "./model-manufactoring-list/model-manufactoring-list.component";
import { manufactoringListResolver, ModelManufactoringResolver, productManufactoringListResolver, productManufactoringResolver } from "./manufactoring-resolver";
import { ProductManufactoringComponent } from "./product-manufactoring/product-manufactoring.component";
import { ProductManufactoringListComponent } from "./product-manufactoring-list/product-manufactoring-list.component";

export const manufactoringRoutes: Route[] = [
  {
    path: 'model',
    component: ModelManufactoringComponent
  },{
    path: 'product',
    component: ProductManufactoringComponent
  },{
    path: 'model/list',
    component: ModelManufactoringListComponent,
    resolve: {
      manufactoringList: manufactoringListResolver,
    },
  },{
    path: 'product/list',
    component: ProductManufactoringListComponent,
    resolve: {
      manufactoringList: productManufactoringListResolver,
    },
  },{
    path: 'product/:id',
    component: ProductManufactoringComponent,
    resolve:{
      manufactoringList: productManufactoringResolver,
    }
  },{
    path: 'model/:id',
    component: ModelManufactoringComponent,
    resolve:{
      manufactoringList: ModelManufactoringResolver,
    }
  }
];
