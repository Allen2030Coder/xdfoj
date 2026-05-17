(async function() {
  await API.init();

  const App = {
    currentView: 'dashboard',
    currentGroup: null,
    groups: [],
    categories: [],
    trainings: [],
    contests: [],
    students: [],
    submissions: [],
    problems: [],
    stats: {
      trainings: 0,
      contests: 0,
      students: 0,
      submissions: 0
    },

    init() {
      this.bindEvents();
      this.checkAuth();
    },

    bindEvents() {
      document.querySelectorAll('.nav-item[data-view]').forEach(item => {
        item.addEventListener('click', () => {
          const view = item.dataset.view;
          this.switchView(view);
        });
      });

      document.getElementById('btnCreateTraining')?.addEventListener('click', () => this.showCreateTrainingModal());
      document.getElementById('btnCreateContest')?.addEventListener('click', () => this.showCreateContestModal());
      document.getElementById('btnNewTraining')?.addEventListener('click', () => this.showCreateTrainingModal());
      document.getElementById('btnNewContest')?.addEventListener('click', () => this.showCreateContestModal());
      document.getElementById('btnViewSubmissions')?.addEventListener('click', () => this.switchView('submissions'));

      document.getElementById('modalClose')?.addEventListener('click', () => this.closeModal());
      document.getElementById('modalOverlay')?.addEventListener('click', (e) => {
        if (e.target === e.currentTarget) this.closeModal();
      });

      document.getElementById('btnSaveToken')?.addEventListener('click', () => this.saveToken());
      document.getElementById('settingToken')?.addEventListener('input', (e) => {
        e.target.type = 'text';
      });

      document.getElementById('trainingSearch')?.addEventListener('input', (e) => this.filterTrainings(e.target.value));
      document.getElementById('contestSearch')?.addEventListener('input', (e) => this.filterContests(e.target.value));
      document.getElementById('problemSearch')?.addEventListener('input', (e) => this.filterProblems(e.target.value));
      document.getElementById('studentSearch')?.addEventListener('input', (e) => this.filterStudents(e.target.value));
      document.getElementById('submissionSearch')?.addEventListener('input', (e) => this.filterSubmissions(e.target.value));
    },

    async checkAuth() {
      const token = API.getToken();
      if (token) {
        try {
          const userInfo = await API.getUserInfo();
          if (userInfo.data?.user) {
            this.updateUserInfo(userInfo.data.user);
            this.loadDashboard();
          } else {
            this.showLoginPrompt();
          }
        } catch (e) {
          console.error('Auth check failed:', e);
          this.showLoginPrompt();
        }
      } else {
        this.showLoginPrompt();
      }
    },

    showLoginPrompt() {
      document.getElementById('userName').textContent = '点击设置 Token';
      document.getElementById('userName').parentElement.addEventListener('click', () => {
        this.switchView('settings');
      });
    },

    updateUserInfo(user) {
      const nameEl = document.getElementById('userName');
      const avatarEl = document.getElementById('userAvatar');
      if (nameEl) nameEl.textContent = user.username || user.nickname || '教师';
      if (avatarEl) {
        avatarEl.innerHTML = user.avatar
          ? `<img src="${user.avatar}" alt="avatar">`
          : `<svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="8" r="4" stroke="currentColor" stroke-width="2"/>
              <path d="M4 20c0-4 4-6 8-6s8 2 8 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>`;
      }
    },

    saveToken() {
      const tokenInput = document.getElementById('settingToken');
      if (tokenInput) {
        API.setToken(tokenInput.value);
        this.showToast('Token 已保存', 'success');
        this.checkAuth();
      }
    },

    switchView(view) {
      document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
      document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

      const viewEl = document.getElementById(`view${view.charAt(0).toUpperCase() + view.slice(1)}`);
      const navEl = document.getElementById(`nav${view.charAt(0).toUpperCase() + view.slice(1)}`);

      if (viewEl) viewEl.classList.remove('hidden');
      if (navEl) navEl.classList.add('active');

      this.currentView = view;
      this.loadViewData(view);
    },

    async loadViewData(view) {
      switch (view) {
        case 'dashboard':
          await this.loadDashboard();
          break;
        case 'trainings':
          await this.loadTrainings();
          break;
        case 'contests':
          await this.loadContests();
          break;
        case 'problems':
          await this.loadProblems();
          break;
        case 'students':
          await this.loadStudents();
          break;
        case 'submissions':
          await this.loadSubmissions();
          break;
      }
    },

    async loadDashboard() {
      try {
        const [userInfo, groupList] = await Promise.all([
          API.getUserInfo(),
          API.getGroupList(true)
        ]);

        if (groupList.data?.groupList) {
          this.groups = groupList.data.groupList;
          this.currentGroup = this.groups[0];
        }

        await this.loadStats();
        this.updateDashboard();
      } catch (e) {
        console.error('Dashboard load error:', e);
        this.showToast('加载数据失败', 'error');
      }
    },

    async loadStats() {
      if (!this.currentGroup) return;

      try {
        const [trainingRes, contestRes, memberRes] = await Promise.all([
          API.getGroupTrainingList(this.currentGroup.groupId, { limit: 1000 }),
          API.getGroupContestList(this.currentGroup.groupId, { limit: 1000 }),
          API.getGroupMemberList(this.currentGroup.groupId, { limit: 1 })
        ]);

        this.stats.trainings = trainingRes.data?.total || 0;
        this.stats.contests = contestRes.data?.total || 0;
        this.stats.students = memberRes.data?.total || 0;
      } catch (e) {
        console.error('Stats load error:', e);
      }
    },

    updateDashboard() {
      const statEls = {
        trainings: document.getElementById('statTrainings'),
        contests: document.getElementById('statContests'),
        students: document.getElementById('statStudents'),
        submissions: document.getElementById('statSubmissions')
      };

      if (statEls.trainings) statEls.trainings.textContent = this.stats.trainings;
      if (statEls.contests) statEls.contests.textContent = this.stats.contests;
      if (statEls.students) statEls.students.textContent = this.stats.students;
      if (statEls.submissions) statEls.submissions.textContent = this.stats.submissions;
    },

    async loadTrainings() {
      const tbody = document.getElementById('trainingsTableBody');
      if (!tbody) return;

      tbody.innerHTML = '<tr class="loading-row"><td colspan="8"><div class="loading-spinner"></div>加载中...</td></tr>';

      try {
        if (this.currentGroup) {
          const res = await API.getGroupTrainingList(this.currentGroup.groupId, { limit: 50 });
          this.trainings = res.data?.trainingList || [];
        } else {
          const res = await API.getTrainingList({ limit: 50 });
          this.trainings = res.data?.trainingList || [];
        }
        this.renderTrainings();
      } catch (e) {
        console.error('Load trainings error:', e);
        tbody.innerHTML = '<tr><td colspan="8" class="empty-state">加载失败</td></tr>';
      }
    },

    renderTrainings() {
      const tbody = document.getElementById('trainingsTableBody');
      if (!tbody) return;

      if (this.trainings.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="empty-state">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            <rect x="8" y="8" width="32" height="32" rx="4" stroke="currentColor" stroke-width="2"/>
            <path d="M16 20h16M16 28h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
          <h4>暂无训练</h4>
          <p>点击右上角按钮创建第一个训练</p>
        </td></tr>`;
        return;
      }

      tbody.innerHTML = this.trainings.map(t => {
        const status = this.getTrainingStatus(t);
        return `<tr data-id="${t.tid || t.trainingId}">
          <td>${t.tid || t.trainingId}</td>
          <td><strong>${this.escapeHtml(t.title || t.name)}</strong></td>
          <td>${this.escapeHtml(t.categoryName || '-')}</td>
          <td>${t.problemCount || 0}</td>
          <td>${this.formatDate(t.startTime)}</td>
          <td>${this.formatDate(t.endTime)}</td>
          <td><span class="status-badge ${status.class}">${status.text}</span></td>
          <td class="table-actions">
            <button onclick="App.viewTraining('${t.tid || t.trainingId}')">查看</button>
            <button onclick="App.editTraining('${t.tid || t.trainingId}')">编辑</button>
            <button class="danger" onclick="App.deleteTraining('${t.tid || t.trainingId}')">删除</button>
          </td>
        </tr>`;
      }).join('');
    },

    getTrainingStatus(training) {
      const now = Date.now();
      const start = training.startTime;
      const end = training.endTime;

      if (now < start) return { class: 'status-pending', text: '未开始' };
      if (now > end) return { class: 'status-ended', text: '已结束' };
      return { class: 'status-active', text: '进行中' };
    },

    async loadContests() {
      const tbody = document.getElementById('contestsTableBody');
      if (!tbody) return;

      tbody.innerHTML = '<tr class="loading-row"><td colspan="7"><div class="loading-spinner"></div>加载中...</td></tr>';

      try {
        if (this.currentGroup) {
          const res = await API.getGroupContestList(this.currentGroup.groupId, { limit: 50 });
          this.contests = res.data?.contestList || [];
        } else {
          const res = await API.getContestList({ limit: 50 });
          this.contests = res.data?.contestList || [];
        }
        this.renderContests();
      } catch (e) {
        console.error('Load contests error:', e);
        tbody.innerHTML = '<tr><td colspan="7" class="empty-state">加载失败</td></tr>';
      }
    },

    renderContests() {
      const tbody = document.getElementById('contestsTableBody');
      if (!tbody) return;

      if (this.contests.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="empty-state">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            <path d="M24 8l8 16 18 3-13 13 3 18-16-8-16 8 3-18L8 27l18-3 8-16z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
          </svg>
          <h4>暂无比赛</h4>
          <p>点击右上角按钮创建第一个比赛</p>
        </td></tr>`;
        return;
      }

      tbody.innerHTML = this.contests.map(c => {
        const status = this.getContestStatus(c);
        return `<tr data-id="${c.cid || c.contestId}">
          <td>${c.cid || c.contestId}</td>
          <td><strong>${this.escapeHtml(c.title || c.name)}</strong></td>
          <td>${c.problemCount || 0}</td>
          <td>${this.formatDate(c.startTime)}</td>
          <td>${this.formatDate(c.endTime)}</td>
          <td><span class="status-badge ${status.class}">${status.text}</span></td>
          <td class="table-actions">
            <button onclick="App.viewContest('${c.cid || c.contestId}')">查看</button>
            <button onclick="App.editContest('${c.cid || c.contestId}')">编辑</button>
            <button class="danger" onclick="App.deleteContest('${c.cid || c.contestId}')">删除</button>
          </td>
        </tr>`;
      }).join('');
    },

    getContestStatus(contest) {
      const now = Date.now();
      const start = contest.startTime;
      const end = contest.endTime;

      if (now < start) return { class: 'status-pending', text: '未开始' };
      if (now > end) return { class: 'status-ended', text: '已结束' };
      return { class: 'status-active', text: '进行中' };
    },

    async loadProblems() {
      const tbody = document.getElementById('problemsTableBody');
      if (!tbody) return;

      tbody.innerHTML = '<tr class="loading-row"><td colspan="6"><div class="loading-spinner"></div>加载中...</td></tr>';

      try {
        const res = await API.getProblemList({ limit: 50 });
        this.problems = res.data?.problemList || [];
        this.renderProblems();
      } catch (e) {
        console.error('Load problems error:', e);
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state">加载失败</td></tr>';
      }
    },

    renderProblems() {
      const tbody = document.getElementById('problemsTableBody');
      if (!tbody) return;

      if (this.problems.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="empty-state">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            <rect x="8" y="6" width="32" height="36" rx="4" stroke="currentColor" stroke-width="2"/>
            <path d="M16 16l6 6-6 6M26 28h6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <h4>暂无题目</h4>
        </td></tr>`;
        return;
      }

      tbody.innerHTML = this.problems.map(p => {
        const difficultyClass = `difficulty-${(p.difficulty || 'medium').toLowerCase()}`;
        const difficultyText = { easy: '简单', medium: '中等', hard: '困难' }[p.difficulty?.toLowerCase()] || p.difficulty;
        const tags = (p.tags || []).slice(0, 3).map(t => `<span class="problem-tag">${this.escapeHtml(t)}</span>`).join('');

        return `<tr data-id="${p.problemId || p.displayId}">
          <td>${p.displayId || p.problemId}</td>
          <td><strong>${this.escapeHtml(p.title)}</strong></td>
          <td><span class="status-badge ${difficultyClass}">${difficultyText}</span></td>
          <td>${p.acceptedRate ? (p.acceptedRate * 100).toFixed(1) + '%' : '-'}</td>
          <td>${tags}</td>
          <td class="table-actions">
            <button onclick="App.viewProblem('${p.problemId || p.displayId}')">查看</button>
            <button onclick="App.editProblem('${p.problemId || p.displayId}')">编辑</button>
          </td>
        </tr>`;
      }).join('');
    },

    async loadStudents() {
      const tbody = document.getElementById('studentsTableBody');
      if (!tbody) return;

      tbody.innerHTML = '<tr class="loading-row"><td colspan="7"><div class="loading-spinner"></div>加载中...</td></tr>';

      try {
        if (this.currentGroup) {
          const res = await API.getGroupMemberList(this.currentGroup.groupId, { limit: 50 });
          this.students = res.data?.memberList || [];
        } else {
          this.students = [];
        }
        this.renderStudents();
      } catch (e) {
        console.error('Load students error:', e);
        tbody.innerHTML = '<tr><td colspan="7" class="empty-state">加载失败</td></tr>';
      }
    },

    renderStudents() {
      const tbody = document.getElementById('studentsTableBody');
      if (!tbody) return;

      if (this.students.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="empty-state">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            <circle cx="20" cy="16" r="8" stroke="currentColor" stroke-width="2"/>
            <path d="M6 42c0-8 6-14 14-14s14 6 14 14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
          <h4>暂无学生</h4>
          <p>请先选择一个班级</p>
        </td></tr>`;
        return;
      }

      tbody.innerHTML = this.students.map(s => {
        return `<tr data-id="${s.uid || s.userId}">
          <td>${s.studentCode || s.uid}</td>
          <td>${this.escapeHtml(s.username || s.nickname || s.name)}</td>
          <td>${this.escapeHtml(s.groupName || '-')}</td>
          <td>${s.submitCount || 0}</td>
          <td>${s.acceptedCount || 0}</td>
          <td>${this.formatDate(s.lastSubmitTime)}</td>
          <td class="table-actions">
            <button onclick="App.viewStudentDetail('${s.uid || s.userId}')">详情</button>
            <button onclick="App.viewStudentSubmissions('${s.uid || s.userId}')">提交</button>
          </td>
        </tr>`;
      }).join('');
    },

    async loadSubmissions() {
      const tbody = document.getElementById('submissionsTableBody');
      if (!tbody) return;

      tbody.innerHTML = '<tr class="loading-row"><td colspan="8"><div class="loading-spinner"></div>加载中...</td></tr>';

      try {
        const res = await API.getSubmissionList({ onlyMine: false, limit: 50 });
        this.submissions = res.data?.submissionList || [];
        this.renderSubmissions();
      } catch (e) {
        console.error('Load submissions error:', e);
        tbody.innerHTML = '<tr><td colspan="8" class="empty-state">加载失败</td></tr>';
      }
    },

    renderSubmissions() {
      const tbody = document.getElementById('submissionsTableBody');
      if (!tbody) return;

      if (this.submissions.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="empty-state">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            <path d="M10 30l10-10 8 8 14-16" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <h4>暂无提交记录</h4>
        </td></tr>`;
        return;
      }

      tbody.innerHTML = this.submissions.map(s => {
        const statusMap = {
          'Accepted': { class: 'status-accepted', text: '通过' },
          'Wrong Answer': { class: 'status-wrong', text: '错误' },
          'Time Limit Exceeded': { class: 'status-wrong', text: '超时' },
          'Memory Limit Exceeded': { class: 'status-wrong', text: '内存超限' },
          'Compile Error': { class: 'status-ce', text: '编译错误' }
        };
        const status = statusMap[s.status] || { class: '', text: s.status || '-' };

        return `<tr data-id="${s.submitId}">
          <td>${s.submitId}</td>
          <td>${this.escapeHtml(s.username || '-')}</td>
          <td>${s.problemId || s.displayId || '-'}</td>
          <td><span class="status-badge ${status.class}">${status.text}</span></td>
          <td>${s.language || '-'}</td>
          <td>${s.timeCost ? s.timeCost + 'ms' : '-'}</td>
          <td>${s.memoryCost ? s.memoryCost + 'KB' : '-'}</td>
          <td>${this.formatDate(s.submitTime)}</td>
        </tr>`;
      }).join('');
    },

    filterTrainings(keyword) {
      this.filterAndRender('trainings', keyword);
    },

    filterContests(keyword) {
      this.filterAndRender('contests', keyword);
    },

    filterProblems(keyword) {
      this.filterAndRender('problems', keyword);
    },

    filterStudents(keyword) {
      this.filterAndRender('students', keyword);
    },

    filterSubmissions(keyword) {
      this.filterAndRender('submissions', keyword);
    },

    filterAndRender(type, keyword) {
      const allItems = this[type];
      const keywordLower = keyword.toLowerCase();

      const filtered = allItems.filter(item => {
        const title = (item.title || item.name || '').toLowerCase();
        const id = String(item.tid || item.cid || item.problemId || item.uid || '').toLowerCase();
        const username = (item.username || '').toLowerCase();
        return title.includes(keywordLower) || id.includes(keywordLower) || username.includes(keywordLower);
      });

      const original = this[type];
      this[type] = filtered;

      switch (type) {
        case 'trainings': this.renderTrainings(); break;
        case 'contests': this.renderContests(); break;
        case 'problems': this.renderProblems(); break;
        case 'students': this.renderStudents(); break;
        case 'submissions': this.renderSubmissions(); break;
      }

      this[type] = original;
    },

    showCreateTrainingModal() {
      this.showModal('新建训练', `
        <form id="trainingForm">
          <div class="form-group">
            <label>训练名称</label>
            <input type="text" name="title" required placeholder="输入训练名称">
          </div>
          <div class="form-group">
            <label>分类</label>
            <select name="categoryId">
              <option value="">请选择分类</option>
            </select>
          </div>
          <div class="form-group">
            <label>开始时间</label>
            <input type="datetime-local" name="startTime" required>
          </div>
          <div class="form-group">
            <label>结束时间</label>
            <input type="datetime-local" name="endTime" required>
          </div>
          <div class="form-group">
            <label>描述</label>
            <textarea name="description" placeholder="训练描述（可选）"></textarea>
          </div>
        </form>
      `, [
        { text: '取消', class: 'btn-secondary', action: () => this.closeModal() },
        { text: '创建', class: 'btn-primary', action: () => this.createTraining() }
      ]);
    },

    async createTraining() {
      const form = document.getElementById('trainingForm');
      if (!form) return;

      const formData = new FormData(form);
      const data = {
        title: formData.get('title'),
        categoryId: formData.get('categoryId') || undefined,
        startTime: new Date(formData.get('startTime')).getTime(),
        endTime: new Date(formData.get('endTime')).getTime(),
        description: formData.get('description') || '',
        gid: this.currentGroup?.groupId
      };

      try {
        await API.createTraining(data);
        this.showToast('训练创建成功', 'success');
        this.closeModal();
        this.loadTrainings();
      } catch (e) {
        this.showToast('创建失败: ' + e.message, 'error');
      }
    },

    showCreateContestModal() {
      this.showModal('新建比赛', `
        <form id="contestForm">
          <div class="form-group">
            <label>比赛名称</label>
            <input type="text" name="title" required placeholder="输入比赛名称">
          </div>
          <div class="form-group">
            <label>开始时间</label>
            <input type="datetime-local" name="startTime" required>
          </div>
          <div class="form-group">
            <label>结束时间</label>
            <input type="datetime-local" name="endTime" required>
          </div>
          <div class="form-group">
            <label>描述</label>
            <textarea name="description" placeholder="比赛描述（可选）"></textarea>
          </div>
        </form>
      `, [
        { text: '取消', class: 'btn-secondary', action: () => this.closeModal() },
        { text: '创建', class: 'btn-primary', action: () => this.createContest() }
      ]);
    },

    async createContest() {
      const form = document.getElementById('contestForm');
      if (!form) return;

      const formData = new FormData(form);
      const data = {
        title: formData.get('title'),
        startTime: new Date(formData.get('startTime')).getTime(),
        endTime: new Date(formData.get('endTime')).getTime(),
        description: formData.get('description') || '',
        gid: this.currentGroup?.groupId
      };

      try {
        await API.createContest(data);
        this.showToast('比赛创建成功', 'success');
        this.closeModal();
        this.loadContests();
      } catch (e) {
        this.showToast('创建失败: ' + e.message, 'error');
      }
    },

    viewTraining(tid) {
      window.open(`${API.baseUrl}/oj/training/${tid}`, '_blank');
    },

    editTraining(tid) {
      window.open(`${API.baseUrl}/oj/training/${tid}/edit`, '_blank');
    },

    async deleteTraining(tid) {
      if (!confirm('确定要删除这个训练吗？')) return;

      try {
        await API.deleteTraining(tid);
        this.showToast('训练已删除', 'success');
        this.loadTrainings();
      } catch (e) {
        this.showToast('删除失败: ' + e.message, 'error');
      }
    },

    viewContest(cid) {
      window.open(`${API.baseUrl}/oj/contest/${cid}`, '_blank');
    },

    editContest(cid) {
      window.open(`${API.baseUrl}/oj/contest/${cid}/edit`, '_blank');
    },

    async deleteContest(cid) {
      if (!confirm('确定要删除这个比赛吗？')) return;

      try {
        await API.deleteContest(cid);
        this.showToast('比赛已删除', 'success');
        this.loadContests();
      } catch (e) {
        this.showToast('删除失败: ' + e.message, 'error');
      }
    },

    viewProblem(problemId) {
      window.open(`${API.baseUrl}/oj/problem/${problemId}`, '_blank');
    },

    editProblem(problemId) {
      window.open(`${API.baseUrl}/oj/problem/${problemId}/edit`, '_blank');
    },

    viewStudentDetail(uid) {
      window.open(`${API.baseUrl}/oj/user/${uid}`, '_blank');
    },

    viewStudentSubmissions(uid) {
      this.switchView('submissions');
      this.filterSubmissions(uid);
    },

    showModal(title, content, buttons = []) {
      const overlay = document.getElementById('modalOverlay');
      const modal = document.getElementById('modal');
      const modalTitle = document.getElementById('modalTitle');
      const modalBody = document.getElementById('modalBody');
      const modalFooter = document.getElementById('modalFooter');

      if (modalTitle) modalTitle.textContent = title;
      if (modalBody) modalBody.innerHTML = content;
      if (modalFooter) {
        modalFooter.innerHTML = buttons.map(b =>
          `<button class="btn ${b.class}" id="modalBtn${buttons.indexOf(b)}">${b.text}</button>`
        ).join('');

        buttons.forEach((b, i) => {
          document.getElementById(`modalBtn${i}`)?.addEventListener('click', b.action);
        });
      }

      overlay?.classList.remove('hidden');
    },

    closeModal() {
      const overlay = document.getElementById('modalOverlay');
      overlay?.classList.add('hidden');
    },

    showToast(message, type = 'info') {
      const container = document.getElementById('toastContainer');
      if (!container) return;

      const icons = {
        success: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="8" stroke="#10b981" stroke-width="2"/><path d="M6 10l3 3 5-6" stroke="#10b981" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        error: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="8" stroke="#ef4444" stroke-width="2"/><path d="M7 7l6 6M13 7l-6 6" stroke="#ef4444" stroke-width="2" stroke-linecap="round"/></svg>',
        warning: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M10 3l8 14H2L10 3z" stroke="#f59e0b" stroke-width="2" stroke-linejoin="round"/><path d="M10 8v4M10 14v1" stroke="#f59e0b" stroke-width="2" stroke-linecap="round"/></svg>',
        info: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="8" stroke="#3b82f6" stroke-width="2"/><path d="M10 9v5M10 7v1" stroke="#3b82f6" stroke-width="2" stroke-linecap="round"/></svg>'
      };

      const toast = document.createElement('div');
      toast.className = `toast ${type}`;
      toast.innerHTML = `
        <span class="toast-icon">${icons[type]}</span>
        <span class="toast-message">${message}</span>
      `;

      container.appendChild(toast);

      setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
      }, 3000);
    },

    formatDate(timestamp) {
      if (!timestamp) return '-';
      const date = new Date(timestamp);
      return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    },

    escapeHtml(str) {
      if (!str) return '';
      const div = document.createElement('div');
      div.textContent = str;
      return div.innerHTML;
    }
  };

  window.App = App;
  App.init();
})();
