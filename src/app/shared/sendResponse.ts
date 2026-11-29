import { Response } from "express";

export interface IPaginationMeta {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
}

interface IResponseData<T> {
  httpStatusCode: number;
  success: boolean;
  message: string;
  data?: T;
  pagination?: IPaginationMeta;
  count?: number;
}

export const sendResponse = <T>(res: Response, responseData: IResponseData<T>): void => {
  const { httpStatusCode, success, message, data, pagination, count } = responseData;

  res.status(httpStatusCode).json({
    success,
    message,
    ...(count !== undefined ? { count } : {}),
    ...(data !== undefined ? { data } : {}),
    ...(pagination !== undefined ? { pagination } : {}),
  });
};
