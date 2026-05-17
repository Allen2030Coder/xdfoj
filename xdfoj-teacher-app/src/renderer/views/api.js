const API = {
  baseUrl: '',

  async init() {
    if (window.electronAPI) {
      this.baseUrl = await window.electronAPI.getApiBaseUrl();
    } else {
      this.baseUrl = 'https://code.xdf.cn';
    }
  },

  getToken() {
    return localStorage.getItem('xdfoj_token') || '';
  },

  setToken(token) {
    localStorage.setItem('xdfoj_token', token);
  },

  clearToken() {
    localStorage.removeItem('xdfoj_token');
  },

  async request(path, method = 'GET', body = null) {
    const url = this.baseUrl + path;
    const headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json, text/plain, */*'
    };

    const token = this.getToken();
    if (token) {
      headers['Authorization'] = token;
    }

    const options = {
      method,
      headers,
      credentials: 'include'
    };

    if (body && method !== 'GET') {
      options.body = JSON.stringify(body);
    }

    try {
      const response = await fetch(url, options);
      const data = await response.json();

      if (response.ok && data) {
        return data;
      } else {
        throw new Error(data.msg || data.message || '请求失败');
      }
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  },

  async getUserInfo() {
    return this.request('/api/oj/get-user-home-info');
  },

  async getGroupList(onlyMine = true) {
    return this.request(`/api/oj/get-group-list?onlyMine=${onlyMine}&limit=100&currentPage=1`);
  },

  async getTrainingCategories() {
    return this.request('/api/oj/get-training-category');
  },

  async getTrainingList(params = {}) {
    const query = new URLSearchParams({
      limit: params.limit || 20,
      currentPage: params.currentPage || 1,
      ...params
    }).toString();
    return this.request(`/api/oj/get-training-list?${query}`);
  },

  async getGroupTrainingList(gid, params = {}) {
    const query = new URLSearchParams({
      limit: params.limit || 20,
      currentPage: params.currentPage || 1,
      ...params
    }).toString();
    return this.request(`/api/oj/group/get-training-list?gid=${gid}&${query}`);
  },

  async getTrainingDetail(tid) {
    return this.request(`/api/oj/get-training-detail?tid=${tid}`);
  },

  async createTraining(data) {
    return this.request('/api/oj/group/training', 'POST', data);
  },

  async updateTraining(tid, data) {
    return this.request(`/api/oj/group/training?tid=${tid}`, 'PUT', data);
  },

  async deleteTraining(tid) {
    return this.request(`/api/oj/group/training?tid=${tid}`, 'DELETE');
  },

  async getContestList(params = {}) {
    const query = new URLSearchParams({
      limit: params.limit || 20,
      currentPage: params.currentPage || 1,
      ...params
    }).toString();
    return this.request(`/api/oj/get-contest-list?${query}`);
  },

  async getGroupContestList(gid, params = {}) {
    const query = new URLSearchParams({
      limit: params.limit || 20,
      currentPage: params.currentPage || 1,
      ...params
    }).toString();
    return this.request(`/api/oj/group/get-contest-list?gid=${gid}&${query}`);
  },

  async getContestInfo(cid) {
    return this.request(`/api/oj/get-contest-info?cid=${cid}`);
  },

  async createContest(data) {
    return this.request('/api/oj/group/contest', 'POST', data);
  },

  async updateContest(cid, data) {
    return this.request(`/api/oj/group/contest?cid=${cid}`, 'PUT', data);
  },

  async deleteContest(cid) {
    return this.request(`/api/oj/group/contest?cid=${cid}`, 'DELETE');
  },

  async getProblemList(params = {}) {
    const query = new URLSearchParams({
      limit: params.limit || 20,
      currentPage: params.currentPage || 1,
      keyword: params.keyword || '',
      ...params
    }).toString();
    return this.request(`/api/oj/get-problem-list?${query}`);
  },

  async getProblemDetail(problemId) {
    return this.request(`/api/oj/get-problem-detail?problemId=${problemId}`);
  },

  async getGroupMemberList(gid, params = {}) {
    const query = new URLSearchParams({
      limit: params.limit || 50,
      currentPage: params.currentPage || 1,
      ...params
    }).toString();
    return this.request(`/api/oj/group/get-member-list?gid=${gid}&${query}`);
  },

  async getSubmissionList(params = {}) {
    const query = new URLSearchParams({
      onlyMine: params.onlyMine || false,
      limit: params.limit || 50,
      currentPage: params.currentPage || 1,
      ...params
    }).toString();
    return this.request(`/api/oj/get-submission-list?${query}`);
  },

  async getContestSubmissions(cid, params = {}) {
    const query = new URLSearchParams({
      onlyMine: params.onlyMine || false,
      ...params
    }).toString();
    return this.request(`/api/oj/contest-submissions?cid=${cid}&${query}`);
  },

  async getSubmissionDetail(submitId) {
    return this.request(`/api/oj/get-submission-detail?submitId=${submitId}`);
  },

  async getAllCaseResult(submitId) {
    return this.request(`/api/oj/get-all-case-result?submitId=${submitId}`);
  }
};

window.API = API;
