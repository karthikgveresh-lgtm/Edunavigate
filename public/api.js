const API_BASE = '/api';

// Helper to construct headers
function getHeaders(extraHeaders = {}) {
  const token = localStorage.getItem('authToken');
  const headers = {
    'Content-Type': 'application/json',
    ...extraHeaders
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

// Helper to handle API responses
async function handleResponse(response) {
  if (!response.ok) {
    let errorMsg = 'An error occurred';
    try {
      const errJson = await response.json();
      errorMsg = errJson.error || errorMsg;
    } catch (e) {
      // Not JSON
    }
    throw new Error(errorMsg);
  }
  return response.json();
}

export const api = {
  // Auth
  async login(username, password) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ username, password })
    });
    const data = await handleResponse(res);
    if (data.token) {
      localStorage.setItem('authToken', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
    }
    return data;
  },

  async register(username, email, password) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ username, email, password })
    });
    const data = await handleResponse(res);
    if (data.token) {
      localStorage.setItem('authToken', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
    }
    return data;
  },

  logout() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
  },

  getCurrentUser() {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },

  async getProfile() {
    const res = await fetch(`${API_BASE}/auth/me`, {
      method: 'GET',
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  // Colleges
  async getColleges(params = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        query.append(key, val);
      }
    });

    const res = await fetch(`${API_BASE}/colleges?${query.toString()}`, {
      method: 'GET',
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  async getCollegeDetail(id) {
    const res = await fetch(`${API_BASE}/colleges/${id}`, {
      method: 'GET',
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  // Reviews
  async postReview(collegeId, reviewData) {
    const res = await fetch(`${API_BASE}/colleges/${collegeId}/reviews`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(reviewData)
    });
    return handleResponse(res);
  },

  // Q&A
  async postQuestion(collegeId, questionText) {
    const res = await fetch(`${API_BASE}/colleges/${collegeId}/questions`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ question_text: questionText })
    });
    return handleResponse(res);
  },

  async postAnswer(questionId, answerText) {
    const res = await fetch(`${API_BASE}/questions/${questionId}/answers`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ answer_text: answerText })
    });
    return handleResponse(res);
  },

  // Compare
  async compareColleges(idsArray) {
    const ids = idsArray.join(',');
    const res = await fetch(`${API_BASE}/compare?ids=${ids}`, {
      method: 'GET',
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  // Predictor
  async predictColleges(exam, rank, category, stream = '') {
    const query = new URLSearchParams({ exam, rank, category });
    if (stream) query.append('stream', stream);

    const res = await fetch(`${API_BASE}/predictor?${query.toString()}`, {
      method: 'GET',
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  // Saved Items (Bookmarks)
  async getBookmarks() {
    const res = await fetch(`${API_BASE}/saved/colleges`, {
      method: 'GET',
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  async addBookmark(collegeId) {
    const res = await fetch(`${API_BASE}/saved/colleges`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ college_id: collegeId })
    });
    return handleResponse(res);
  },

  async removeBookmark(collegeId) {
    const res = await fetch(`${API_BASE}/saved/colleges/${collegeId}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  // Saved Comparisons
  async getSavedComparisons() {
    const res = await fetch(`${API_BASE}/saved/comparisons`, {
      method: 'GET',
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  async saveComparison(name, collegeIdsArray) {
    const res = await fetch(`${API_BASE}/saved/comparisons`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ name, college_ids: collegeIdsArray })
    });
    return handleResponse(res);
  }
};
