import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: { 'Content-Type': 'application/json' },
});

// ── Request interceptor — attach token ────────────────────────────────────
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('yatra_token');
        if (token) config.headers.Authorization = `Bearer ${token}`;
        return config;
    },
    (error) => Promise.reject(error)
);

// ── Response interceptor — handle 401 auto-logout ────────────────────────
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('yatra_token');
            localStorage.removeItem('yatra_driver_auth'); // ✅ also clear driver session
            // Redirect to correct login based on current path
            const isDriverPath = window.location.pathname.includes('/driver');
            if (isDriverPath && !window.location.pathname.includes('/login')) {
                window.location.href = '/driver/login';
            } else if (!isDriverPath && !window.location.pathname.includes('/login')) {
                window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

// ─────────────────────────────────────────────────────────────────────────
// PASSENGER AUTH
// ─────────────────────────────────────────────────────────────────────────
export const authApi = {
    login:      (credentials) => api.post('/auth/login', credentials),
    otpLogin:   (phone, otp)  => api.post('/auth/otp-login', { phone, otp }),
    register:   (userData)    => api.post('/auth/register', userData),
    getProfile: ()            => api.get('/auth/me'),
};

// ─────────────────────────────────────────────────────────────────────────
// DRIVER AUTH
// ─────────────────────────────────────────────────────────────────────────
export const driverAuthApi = {
    sendOtp:   (licenseId)       => api.post('/driver-auth/send-otp',   { licenseId }),
    verifyOtp: (licenseId, otp)  => api.post('/driver-auth/verify-otp', { licenseId, otp }),
    login:     (licenseId)       => api.post('/driver-auth/login',       { licenseId }), // fallback
    me:        ()                => api.get('/driver-auth/me'),
    logout:    ()                => api.post('/driver-auth/logout'),
};

// ─────────────────────────────────────────────────────────────────────────
// USERS (passenger-facing)
// ─────────────────────────────────────────────────────────────────────────
export const userApi = {
    getProfile:            ()        => api.get('/users/me'),
    updateProfile:         (data)    => api.put('/users/me', data),
    updateImage:           (formData) => api.post('/users/me/image', formData, {
                                            headers: { 'Content-Type': 'multipart/form-data' },
                                        }),
    getFavoriteStops:      ()        => api.get('/users/me/stops'),
    addFavoriteStop:       (stop)    => api.post('/users/me/stops', stop),
    removeFavoriteStop:    (stopId)  => api.delete(`/users/me/stops/${stopId}`),
    getNotifications:      ()        => api.get('/users/me/notifications'),
    updateNotifications:   (prefs)   => api.put('/users/me/notifications', prefs),
    getEmergencyContacts:  ()        => api.get('/users/me/emergency-contacts'),
    addEmergencyContact:   (contact) => api.post('/users/me/emergency-contacts', contact),
    removeEmergencyContact:(id)      => api.delete(`/users/me/emergency-contacts/${id}`),
};

// ─────────────────────────────────────────────────────────────────────────
// DRIVERS
// ─────────────────────────────────────────────────────────────────────────
export const driverApi = {
    // ── Self-service (driver panel) ───────────────────────────────────────
    getMe:          ()         => api.get('/drivers/me'),
    updateProfile:  (data)     => api.put('/drivers/me', data),
    updateImage:    (formData) => api.post('/drivers/me/image', formData, {
                                     headers: { 'Content-Type': 'multipart/form-data' },
                                 }),
    // ── Admin CRUD ────────────────────────────────────────────────────────
    getAll:  ()           => api.get('/drivers'),
    getOne:  (id)         => api.get(`/drivers/${id}`),
    create:  (data)       => api.post('/drivers', data),
    update:  (id, data)   => api.put(`/drivers/${id}`, data),
    delete:  (id)         => api.delete(`/drivers/${id}`),
};

// ─────────────────────────────────────────────────────────────────────────
// BUSES
// ─────────────────────────────────────────────────────────────────────────
export const busApi = {
    // ── Driver-facing ─────────────────────────────────────────────────────
    getOne:        (id)          => api.get(`/buses/${id}`),
    setTripStatus: (id, status)  => api.patch(`/buses/${id}/trip-status`, { tripStatus: status }),
    setStatus:     (id, status)  => api.patch(`/buses/${id}/status`,      { status }),
    // ── Admin CRUD ────────────────────────────────────────────────────────
    getAll:  ()           => api.get('/buses'),
    create:  (data)       => api.post('/buses', data),
    update:  (id, data)   => api.put(`/buses/${id}`, data),
    delete:  (id)         => api.delete(`/buses/${id}`),
};

// ─────────────────────────────────────────────────────────────────────────
// ROUTES
// ─────────────────────────────────────────────────────────────────────────
export const routeApi = {
    getAll:  ()         => api.get('/routes'),
    getOne:  (id)       => api.get(`/routes/${id}`),
    create:  (data)     => api.post('/routes', data),
    update:  (id, data) => api.put(`/routes/${id}`, data),
    delete:  (id)       => api.delete(`/routes/${id}`),
};

// ─────────────────────────────────────────────────────────────────────────
// STOPS
// ─────────────────────────────────────────────────────────────────────────
export const stopApi = {
    getAll:  ()         => api.get('/stops'),
    getOne:  (id)       => api.get(`/stops/${id}`),
    create:  (data)     => api.post('/stops', data),
    update:  (id, data) => api.put(`/stops/${id}`, data),
    delete:  (id)       => api.delete(`/stops/${id}`),
};

// ─────────────────────────────────────────────────────────────────────────
// SCHEDULES
// ─────────────────────────────────────────────────────────────────────────
export const scheduleApi = {
    // ── Driver-facing ─────────────────────────────────────────────────────
    getMy:        ()          => api.get('/schedules/my'),           // Today's schedule
    getMyAll:     ()          => api.get('/schedules/my/all'),       // All assigned schedules
    updateStatus: (id, status) => api.patch(`/schedules/${id}/status`, { status }),
    // ── Public ────────────────────────────────────────────────────────────
    getAll:       (day)       => api.get(`/schedules${day ? `?day=${day}` : ''}`),
    getByRoute:   (routeId)   => api.get(`/schedules?routeId=${routeId}`),
    getOne:       (id)        => api.get(`/schedules/${id}`),
    // ── Admin CRUD ────────────────────────────────────────────────────────
    create:  (data)       => api.post('/schedules', data),
    update:  (id, data)   => api.put(`/schedules/${id}`, data),
    delete:  (id)         => api.delete(`/schedules/${id}`),
};

// ─────────────────────────────────────────────────────────────────────────
// ALERTS / SOS
// ─────────────────────────────────────────────────────────────────────────
export const alertApi = {
    // ── Driver + passenger ────────────────────────────────────────────────
    getAll:      ()      => api.get('/alerts'),          // Role-aware — driver gets own bus only
    triggerSOS:  (data)  => api.post('/alerts/sos', data),
    getByBus:    (busId) => api.get(`/alerts/bus/${busId}`),
    // ── Admin ─────────────────────────────────────────────────────────────
    resolve:     (id)    => api.put(`/alerts/${id}/resolve`),
    delete:      (id)    => api.delete(`/alerts/${id}`),
};

// ─────────────────────────────────────────────────────────────────────────
// TRACKING
// ─────────────────────────────────────────────────────────────────────────
export const trackingApi = {
    updateGps:  (data)   => api.post('/tracking/gps', data),
    getLive:    (busId)  => busId
                            ? api.get(`/tracking/live/${busId}`)
                            : api.get('/tracking/live'),
    getHistory: (busId)  => api.get(`/tracking/history/${busId}`),
};

// ─────────────────────────────────────────────────────────────────────────
// FEES
// ─────────────────────────────────────────────────────────────────────────
export const feeApi = {
    getAll:       ()            => api.get('/fees'),
    getMyFees:    ()            => api.get('/fees/me'),
    getSummary:   ()            => api.get('/fees/summary'),
    getOne:       (id)          => api.get(`/fees/${id}`),
    create:       (data)        => api.post('/fees', data),
    updateStatus: (id, status)  => api.put(`/fees/${id}`, { status }),
    update:       (id, data)    => api.put(`/fees/${id}`, data),
    delete:       (id)          => api.delete(`/fees/${id}`),
};

// ─────────────────────────────────────────────────────────────────────────
// CHAT
// ─────────────────────────────────────────────────────────────────────────
export const chatApi = {
    getInfo:     (routeId)         => api.get(`/chat/${routeId}`),
    getMessages: (routeId)         => api.get(`/chat/${routeId}/messages`),
    sendMessage: (routeId, text)   => api.post(`/chat/${routeId}/messages`, { text }),
    join:        (routeId, name)   => api.post(`/chat/${routeId}/join`, { name }),
    leave:       (routeId)         => api.post(`/chat/${routeId}/leave`),
    deleteMsg:   (routeId, msgId)  => api.delete(`/chat/${routeId}/messages/${msgId}`),
};

// ─────────────────────────────────────────────────────────────────────────
// HISTORY
// ─────────────────────────────────────────────────────────────────────────
export const historyApi = {
    getAll:   (type) => api.get(`/history${type ? `?type=${type}` : ''}`),
    add:      (data) => api.post('/history', data),
    delete:   (id)   => api.delete(`/history/${id}`),
    clearAll: ()     => api.delete('/history'),
};

// ─────────────────────────────────────────────────────────────────────────
// NOTIFICATIONS (in-app bell)
// ─────────────────────────────────────────────────────────────────────────
export const notificationApi = {
    getAll:         ()    => api.get('/notifications'),
    markRead:       (id)  => api.put(`/notifications/${id}/read`),
    markAllRead:    ()    => api.put('/notifications/read-all'),
    delete:         (id)  => api.delete(`/notifications/${id}`),
    getUnreadCount: ()    => api.get('/notifications/unread-count'),
};

// ─────────────────────────────────────────────────────────────────────────
// SEARCH
// ─────────────────────────────────────────────────────────────────────────
export const searchApi = {
    search: (query, type) => api.get(
        `/search?q=${encodeURIComponent(query)}&type=${encodeURIComponent(type)}`
    ),
};

export default api;