import axios from 'axios';
import { getSocket } from './socket';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

const api = axios.create({
    baseURL: API_URL,
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Request interceptor to add auth token
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('accessToken');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

let refreshing;
async function rotate(refreshToken) {
    const response = await axios.post(API_URL + '/users/refresh-token', { refreshToken }, { withCredentials: true });
    if (refreshToken !== localStorage.getItem('refreshToken')) throw new Error('Account changed');
    const tokens = response.data.data;
    localStorage.setItem('accessToken', tokens.accessToken);
    localStorage.setItem('refreshToken', tokens.refreshToken);
    const socket = getSocket();
    if (socket) {
        socket.auth = { token: tokens.accessToken };
        if (!socket.connected) socket.connect();
    }
}
api.interceptors.response.use(response => response, async error => {
    const config = error.config;
    const refresh = localStorage.getItem('refreshToken');
    if (error.response?.status !== 401 || !config || config._retry || !refresh ||
        ['/users/login', '/users/register', '/users/refresh-token', '/users/send-otp', '/users/verify-otp'].includes(config.url)) {
        throw error;
    }
    config._retry = true;
    if (config.headers.Authorization === 'Bearer ' + localStorage.getItem('accessToken')) {
        try {
            if (!refreshing) refreshing = rotate(refresh).finally(() => { refreshing = null; });
            await refreshing;
        } catch (failure) {
            if ([401,403,404].includes(failure.response?.status) && localStorage.getItem('refreshToken') === refresh) {
                localStorage.removeItem('accessToken');
                localStorage.removeItem('refreshToken');
                window.location.replace('/login');
            }
            throw failure;
        }
    }
    return api(config);
});
export default api;
