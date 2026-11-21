import '../../../core/config/api_config.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/network/authenticated_client.dart';
import '../models/mobile_profile.dart';
import 'profile_repository.dart';

class ProfileApi implements ProfileRepository {
  ProfileApi({required this.client});

  final AuthenticatedClient client;

  @override
  Future<MobileProfile> getProfile() async {
    final response = await client.get('profil');
    try {
      final profile = MobileProfile.fromJson(response.data);
      return profile.withPhotoUrl(
        resolveApiAssetUrl(profile.photoUrl, client.apiClient.config.originUri),
      );
    } on FormatException catch (error) {
      throw ApiException(
        kind: ApiErrorKind.malformed,
        safeMessage: error.message.toString(),
      );
    }
  }
}
