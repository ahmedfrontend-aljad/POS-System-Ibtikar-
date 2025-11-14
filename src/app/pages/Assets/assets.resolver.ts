import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { DataService } from '@services/data.service';
import { PAGE_SIZE } from '@constants/general.constant';
import { assetGroupsApi, assetsApi } from '@constants/api.constant';

export const AssetGroupListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${assetGroupsApi}/GetPagedAssetGroup`, {
    params: { pageNumber: 1, pageSize: PAGE_SIZE },
  });
};

export const AssetsListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${assetsApi}/GetPagedAssetItem`, {
    params: {
      pageNumber: 1,
      pageSize: PAGE_SIZE,
    },
  });
};

export const AssetGroupResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return dataService.get(
    `${assetGroupsApi}/GetAssetGroup?id=${route.params.id}`
  );
};
