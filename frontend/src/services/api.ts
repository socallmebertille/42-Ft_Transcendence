import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL;

export const api = axios.create({
baseURL,
headers: {
	'Content-Type': 'application/json'
}
});

// Add a request interceptor to attach the token if it exists
api.interceptors.request.use(
(config) => {
	const token = localStorage.getItem('token');
	if (token) {
	config.headers = config.headers || {};
	config.headers.Authorization = `Bearer ${token}`;
	}
	return config;
},
(error) => Promise.reject(error)
);

api.interceptors.response.use(
(response) => response,
(error) => {
	if (error.response?.status === 401) {
	// Token expiré ou invalide, rediriger vers le login
	localStorage.removeItem('token');
	window.location.href = '/login';
	}
	return Promise.reject(error);
}
);
