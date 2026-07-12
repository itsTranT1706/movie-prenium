export const PASSWORD_SERVICE = 'PASSWORD_SERVICE';

export interface PasswordServicePort {
  hash(password: string): Promise<string>;
  compare(password: string, hashedPassword: string): Promise<boolean>;
}
