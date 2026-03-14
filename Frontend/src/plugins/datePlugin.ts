import { formatDate, formatDateTime } from '../libs/dateFormatter';

export default {
  install(app: any) {
    app.config.globalProperties.$formatDate = formatDate;
    app.config.globalProperties.$formatDateTime = formatDateTime;
  }
};
