import { ObjectId } from "mongodb";

export interface IContact {
  _id?: ObjectId;
  name: string;
  email: string;
  message: string;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICreateContactPayload {
  name: string;
  email: string;
  message: string;
}

export interface IUpdateContactPayload {
  isRead?: boolean;
}
