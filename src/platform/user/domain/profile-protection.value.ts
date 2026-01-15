import { CompactEncrypt, compactDecrypt, decodeProtectedHeader } from 'jose';
import * as crypto from 'crypto';

import { v4 as uuidv4 } from 'uuid';
import { oops } from '../../../common/application/exception';
/**
 * @example
 * const key = ProfileSecurity.generateKey();
 * const systemKey = ProfileSecurity.generateSystemKey();
 *
 * const profileSecurity = ProfileSecurity.create({ key });
 *
 * const protectedValue = await profileSecurity.encrypt('my sensitive data');
 * protectedValue.kid === ProfileSecurity.getKid(protectedValue.toString()); ; // 'default.1'
 *
 * const plainValue = await profileSecurity.decrypt(protectedValue.toString());
 * console.log(plainValue.toString()); // 'my sensitive data'
 */
export class ProfileSecurity {
  private constructor(
    private readonly key: string,
    /* key id，可用來區分不同加密邏輯, group.version */
    private readonly kid: string = 'default.1',
    /* 固定系統 key，可用 env 或 config 配合kid管理 */
    private readonly systemKey?: string,
  ) {}

  static create(obj: { key: string; kid?: string; systemKey?: string }): ProfileSecurity {
    return new ProfileSecurity(obj.key, obj.kid, obj.systemKey);
  }

  private get realKey(): string {
    return this.systemKey ? `${this.systemKey}.${this.key}` : this.key;
  }

  /**
   * 使用 JWE (Compact Serialization) 將 資料 加密成可存 DB 的字串。
   * - alg: dir（Direct encryption：直接用對稱式 key）
   * - enc: A256GCM（AES-256-GCM）
   */
  async encrypt(data: string): Promise<ProfileProtectedValue> {
    const secret = ProfileSecurity.deriveA256Key(this.realKey);

    const jwe = await new CompactEncrypt(new TextEncoder().encode(data))
      .setProtectedHeader({ alg: 'dir', enc: 'A256GCM', kid: this.kid })
      .encrypt(secret);

    return ProfileProtectedValue.from(jwe, this.kid);
  }

  /**
   * 將 DB 內存的 JWE 字串解密回原始 資料。
   */
  async decrypt(jwe: string): Promise<ProfilePlainValue> {
    const header = decodeProtectedHeader(jwe);
    if (header.kid !== this.kid) {
      throw oops('ProfileSecurity.decrypt: kid 不符合');
    }
    const secret = ProfileSecurity.deriveA256Key(this.realKey);
    const { plaintext } = await compactDecrypt(jwe, secret);
    return ProfilePlainValue.from(new TextDecoder().decode(plaintext), header.kid);
  }

  /**
   * 將任意 key 轉成 32 bytes（A256GCM 需要 256-bit key）。
   * 這裡用 sha256 做簡單 KDF；若你要更嚴謹可換成 HKDF/scrypt。
   */
  private static deriveA256Key(key: string): Uint8Array {
    const hash = crypto.createHash('sha256').update(key, 'utf8').digest();
    return new Uint8Array(hash);
  }

  static generateKey(): string {
    return uuidv4();
  }

  static getKid(protectedValue: string): string {
    const header = decodeProtectedHeader(protectedValue);
    if (!header.kid) {
      throw oops('ProfileSecurity.getKid: kid 不存在');
    }
    return header.kid;
  }
}

export class ProfileProtectedValue {
  private constructor(
    public readonly value: string,
    public readonly kid: string,
  ) {}

  static from(jwe: string, kid: string): ProfileProtectedValue {
    return new ProfileProtectedValue(jwe, kid);
  }

  toString(): string {
    return this.value;
  }
}

export class ProfilePlainValue {
  private constructor(
    public readonly value: string,
    public readonly kid: string,
  ) {}

  static from(plainText: string, kid: string): ProfilePlainValue {
    return new ProfilePlainValue(plainText, kid);
  }

  toString(): string {
    return this.value;
  }
}
