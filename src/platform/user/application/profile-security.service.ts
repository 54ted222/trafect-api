import { UserProfile } from '../domain/user.model';
import { ValueSecurity } from '../domain/value-protection.value';

export class ProfileSecurityService {
  static async encryptProfile(key: string, profile?: UserProfile): Promise<UserProfile | undefined> {
    if (!profile) {
      return profile;
    }
    const security = ValueSecurity.create({ key });
    const nextProfile = { ...profile };

    if (nextProfile.phone) {
      const encryptedPhone = await security.encrypt(nextProfile.phone);
      nextProfile.phone = encryptedPhone.value;
    }

    return nextProfile;
  }

  static async decryptProfile(key: string, profile?: UserProfile): Promise<UserProfile | undefined> {
    if (!profile) {
      return profile;
    }
    const security = ValueSecurity.create({ key });
    const nextProfile = { ...profile };

    if (nextProfile.phone) {
      const decryptedPhone = await security.decrypt(nextProfile.phone);
      nextProfile.phone = decryptedPhone.value;
    }

    return nextProfile;
  }
}
