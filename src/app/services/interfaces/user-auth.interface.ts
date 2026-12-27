export class AppUserAuth {
  id?: string;
  username?: string;
  email?: string;
  role?: UserRole;
}

export enum UserRole {
  USER = 'USER',
  SUPERUSER = 'SUPERUSER',
  ADMIN = 'ADMIN',
}
