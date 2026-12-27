import { PlanType } from './plan.interface';

export class AppUserRegister {
  username: string = '';
  password: string = '';
  email: string = '';
  plan?: PlanType;
}
export interface UserInfo {
  email?: string;
  password?: string;

  username?: string;
}
