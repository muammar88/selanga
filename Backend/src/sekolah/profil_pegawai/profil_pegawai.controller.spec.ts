import { ProfilPegawaiController } from './profil_pegawai.controller';

describe('ProfilPegawaiController', () => {
  it('adds the authenticated employee role to the profile response', async () => {
    const service = {
      getProfile: jest.fn().mockResolvedValue({
        id: 7,
        name: 'Pegawai Uji',
      }),
    };
    const controller = new ProfilPegawaiController(service as any);

    const result = await controller.getProfile(7, 'pegawai');

    expect(service.getProfile).toHaveBeenCalledWith(7);
    expect(result.data).toMatchObject({
      id: 7,
      name: 'Pegawai Uji',
      role: 'pegawai',
    });
  });
});
