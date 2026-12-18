import axios from 'axios';
import { message } from 'antd';

axios.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
      return Promise.reject(error);
    }
    
    if (error.code === 'ERR_NETWORK') {
      message.error('Network error. Please check your internet connection.');
    } else if (error.response?.status >= 500) {
      message.error('Server temporarily unavailable. Please try again later.');
    }
    
    return Promise.reject(error);
  }
);

export default axios;