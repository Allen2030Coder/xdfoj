const API = {
  baseUrl: 'https://code.xdf.cn',

  init() {
    const savedUrl = localStorage.getItem('xdfoj_api_url');
    if (savedUrl) {
      this.baseUrl = savedUrl;
    }
  },

  getToken() {
    return localStorage.getItem('xdfoj_token') || '';
  },

  setToken(token) {
    localStorage.setItem('xdfoj_token', token);
  },

  setApiUrl(url) {
    this.baseUrl = url;
    localStorage.setItem('xdfoj_api_url', url);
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
      let data;
      try {
        data = await response.json();
      } catch (e) {
        data = null;
      }

      if (response.ok && data) {
        return data;
      } else if (response.ok) {
        return { status: 200, data: null };
      } else {
        throw new Error(data?.msg || data?.message || `请求失败 (${response.status})`);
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
    const queryParams = new URLSearchParams();
    queryParams.append('limit', params.limit || 20);
    queryParams.append('currentPage', params.currentPage || 1);
    if (params.keyword) queryParams.append('keyword', params.keyword);
    return this.request(`/api/oj/get-training-list?${queryParams.toString()}`);
  },

  async getGroupTrainingList(gid, params = {}) {
    const queryParams = new URLSearchParams();
    queryParams.append('limit', params.limit || 50);
    queryParams.append('currentPage', params.currentPage || 1);
    return this.request(`/api/oj/group/get-training-list?gid=${gid}&${queryParams.toString()}`);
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
    const queryParams = new URLSearchParams();
    queryParams.append('limit', params.limit || 20);
    queryParams.append('currentPage', params.currentPage || 1);
    if (params.keyword) queryParams.append('keyword', params.keyword);
    return this.request(`/api/oj/get-contest-list?${queryParams.toString()}`);
  },

  async getGroupContestList(gid, params = {}) {
    const queryParams = new URLSearchParams();
    queryParams.append('limit', params.limit || 50);
    queryParams.append('currentPage', params.currentPage || 1);
    return this.request(`/api/oj/group/get-contest-list?gid=${gid}&${queryParams.toString()}`);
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
    const queryParams = new URLSearchParams();
    queryParams.append('limit', params.limit || 50);
    queryParams.append('currentPage', params.currentPage || 1);
    if (params.keyword) queryParams.append('keyword', params.keyword);
    return this.request(`/api/oj/get-problem-list?${queryParams.toString()}`);
  },

  async getProblemDetail(problemId) {
    return this.request(`/api/oj/get-problem-detail?problemId=${problemId}`);
  },

  async getGroupMemberList(gid, params = {}) {
    const queryParams = new URLSearchParams();
    queryParams.append('limit', params.limit || 50);
    queryParams.append('currentPage', params.currentPage || 1);
    return this.request(`/api/oj/group/get-member-list?gid=${gid}&${queryParams.toString()}`);
  },

  async getSubmissionList(params = {}) {
    const queryParams = new URLSearchParams();
    queryParams.append('onlyMine', params.onlyMine || false);
    queryParams.append('limit', params.limit || 50);
    queryParams.append('currentPage', params.currentPage || 1);
    if (params.problemId) queryParams.append('problemID', params.problemId);
    return this.request(`/api/oj/get-submission-list?${queryParams.toString()}`);
  },

  async getContestSubmissions(cid, params = {}) {
    const queryParams = new URLSearchParams();
    queryParams.append('onlyMine', params.onlyMine || false);
    return this.request(`/api/oj/contest-submissions?cid=${cid}&${queryParams.toString()}`);
  },

  async getSubmissionDetail(submitId) {
    return this.request(`/api/oj/get-submission-detail?submitId=${submitId}`);
  },

  async getAllCaseResult(submitId) {
    return this.request(`/api/oj/get-all-case-result?submitId=${submitId}`);
  }
};

API.init();
window.API = API;
