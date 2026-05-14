import api from '@/service/api_sekolah';

export const settingTelegramService = {
  // GET SETTING
  get: async () => {
    try {
      const response = await api.get('/setting-telegram');
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },

  // UPDATE SETTING
  update: async (data: { telegram_bot_token: string; telegram_chat_id: string }) => {
    try {
      const response = await api.put('/setting-telegram', data);
      return response.data;
    } catch (error) {
      console.error(error);
      throw error;
    }
  },
};
