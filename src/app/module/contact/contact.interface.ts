export interface IContact {
  id: string;
  _id: string;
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
