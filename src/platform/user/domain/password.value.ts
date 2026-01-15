import * as bcrypt from 'bcrypt';

export class UserPassword {
  private constructor(public readonly value: string) {}

  static async hash(plainText: string): Promise<UserPassword> {
    const hashed = await bcrypt.hash(plainText, 10);
    return new UserPassword(hashed);
  }

  static async verify(plainText: string, hashed: string): Promise<boolean> {
    return bcrypt.compare(plainText, hashed);
  }
}
