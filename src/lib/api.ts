const API_BASE_URL = import.meta.env.VITE_API_URL || '';

// Get auth token from localStorage
function getToken(): string | null {
  return localStorage.getItem('auth_token');
}

// Set auth token in localStorage
function setToken(token: string): void {
  localStorage.setItem('auth_token', token);
}

// Remove auth token from localStorage
function removeToken(): void {
  localStorage.removeItem('auth_token');
}

// API request helper
async function apiRequest(endpoint: string, options: RequestInit = {}) {
  const token = getToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || 'Request failed');
  }

  return response.json();
}

// Auth API
export const authAPI = {
  signup: async (data: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    designation: string;
    city?: string;
    password: string;
    confirmPassword: string;
    role: 'admin' | 'branch_officer' | 'higher_officer';
    profilePhoto?: File;
  }) => {
    const formData = new FormData();
    formData.append('firstName', data.firstName);
    formData.append('lastName', data.lastName);
    formData.append('email', data.email);
    formData.append('phone', data.phone);
    formData.append('designation', data.designation);
    if (data.city) formData.append('city', data.city);
    formData.append('password', data.password);
    formData.append('confirmPassword', data.confirmPassword);
    formData.append('role', data.role);
    if (data.profilePhoto) formData.append('profilePhoto', data.profilePhoto);

    const token = getToken();
    const headers: HeadersInit = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/api/signup`, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Signup failed' }));
      throw new Error(error.error || 'Signup failed');
    }

    const result = await response.json();
    if (result.token) {
      setToken(result.token);
    }
    return result;
  },

  login: async (email: string, password: string) => {
    const result = await apiRequest('/api/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (result.token) {
      setToken(result.token);
    }
    return result;
  },

  logout: () => {
    removeToken();
  },

  getProfile: async () => {
    return apiRequest('/api/profile');
  },

  getAllOfficers: async () => {
    return apiRequest('/api/officers');
  },
};

// Accused Records API
export const accusedAPI = {
  getAll: async (params?: { search?: string; category?: string; page?: number; limit?: number }) => {
    const queryParams = new URLSearchParams();
    if (params?.search) queryParams.append('search', params.search);
    if (params?.category) queryParams.append('category', params.category);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());

    const queryString = queryParams.toString();
    return apiRequest(`/api/accused${queryString ? `?${queryString}` : ''}`);
  },

  getById: async (id: string) => {
    return apiRequest(`/api/accused/${id}`);
  },

  create: async (data: {
    firstName: string;
    lastName: string;
    email?: string;
    phone1: string;
    phone2?: string;
    crimeDescription: string;
    category: string;
    photos?: File[];
    fir?: File;
  }) => {
    const formData = new FormData();
    formData.append('firstName', data.firstName);
    formData.append('lastName', data.lastName);
    if (data.email) formData.append('email', data.email);
    formData.append('phone1', data.phone1);
    if (data.phone2) formData.append('phone2', data.phone2);
    formData.append('crimeDescription', data.crimeDescription);
    formData.append('category', data.category);
    if (data.photos && data.photos.length > 0) {
      data.photos.forEach((photo) => {
        formData.append('photos', photo);
      });
    }
    if (data.fir) formData.append('fir', data.fir);

    const token = getToken();
    const headers: HeadersInit = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/api/accused`, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to create record' }));
      throw new Error(error.error || 'Failed to create record');
    }

    return response.json();
  },

  update: async (id: string, data: {
    firstName: string;
    lastName: string;
    email?: string;
    phone1: string;
    phone2?: string;
    crimeDescription: string;
    category: string;
    status: string;
    photos?: File[];
    fir?: File;
  }) => {
    const formData = new FormData();
    formData.append('firstName', data.firstName);
    formData.append('lastName', data.lastName);
    if (data.email) formData.append('email', data.email);
    formData.append('phone1', data.phone1);
    if (data.phone2) formData.append('phone2', data.phone2);
    formData.append('crimeDescription', data.crimeDescription);
    formData.append('category', data.category);
    formData.append('status', data.status);
    if (data.photos && data.photos.length > 0) {
      data.photos.forEach((photo) => {
        formData.append('photos', photo);
      });
    }
    if (data.fir) formData.append('fir', data.fir);

    const token = getToken();
    const headers: HeadersInit = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/api/accused/${id}`, {
      method: 'PUT',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to update record' }));
      throw new Error(error.error || 'Failed to update record');
    }

    return response.json();
  },

  delete: async (id: string) => {
    return apiRequest(`/api/accused/${id}`, {
      method: 'DELETE',
    });
  },
};
