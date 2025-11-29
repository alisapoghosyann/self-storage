export interface IUploadResult {
  originalFileNames: string[];
  optimizedImageNames?: { [key: string]: string }[];
  itemsId?: number[];
}

export interface IUploadOptions {
  addDate?: boolean;
  addResized?: boolean;
  modelName?: string;
  modelId?: number;
}

export type SequelizeFilter<T> = {
  [K in keyof T]?: T[K] | { [key: symbol]: any };
};
