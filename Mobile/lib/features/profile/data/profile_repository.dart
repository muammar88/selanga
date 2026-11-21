import '../models/mobile_profile.dart';

abstract class ProfileRepository {
  Future<MobileProfile> getProfile();

  Future<MobileProfile> updateProfile(MobileProfileUpdate update);
}
