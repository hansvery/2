// ===== 应用主入口 =====
// 路由控制：登录页 → 主页（相册/愿望清单/设置 Tab 切换）
// Firebase 初始化后用 compat SDK API 操作数据库和存储

var App = {
  state: {
    currentPage: 'album',
    loggedIn: false,
    deviceId: ''
  },

  init() {
    this.state.deviceId = this.getOrCreateDeviceId();

    if (!initFirebase()) {
      this.showToast('初始化失败，请检查网络连接', 'error');
      return;
    }

    this.checkLoginStatus().then(function () {
      App.bindEvents();
      if (App.state.loggedIn) {
        App.showMainScreen();
        App.startDataListeners();
      } else {
        App.showLoginScreen();
      }
    });
  },

  getOrCreateDeviceId() {
    var id = localStorage.getItem('our_moments_device_id');
    if (!id) {
      id = 'd_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 6);
      localStorage.setItem('our_moments_device_id', id);
    }
    return id;
  },

  checkLoginStatus() {
    var token = localStorage.getItem('our_moments_token');
    if (token) {
      try {
        var data = JSON.parse(token);
        if (Date.now() < data.expiry) {
          this.state.loggedIn = true;
          return Promise.resolve();
        }
      } catch (e) {}
    }
    localStorage.removeItem('our_moments_token');
    this.state.loggedIn = false;
    return Promise.resolve();
  },

  saveLoginToken() {
    var token = JSON.stringify({ expiry: Date.now() + 7 * 24 * 60 * 60 * 1000 });
    localStorage.setItem('our_moments_token', token);
    this.state.loggedIn = true;
  },

  clearLoginToken() {
    localStorage.removeItem('our_moments_token');
    this.state.loggedIn = false;
  },

  showLoginScreen() {
    document.getElementById('login-screen').classList.remove('hidden');
    document.getElementById('main-screen').classList.add('hidden');
  },

  showMainScreen() {
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('main-screen').classList.remove('hidden');
    this.switchPage('album');
  },

  switchPage(page) {
    this.state.currentPage = page;

    document.getElementById('album-page').classList.toggle('hidden', page !== 'album');
    document.getElementById('wishlist-page').classList.toggle('hidden', page !== 'wishlist');
    document.getElementById('settings-page').classList.toggle('hidden', page !== 'settings');

    document.getElementById('fab-upload').classList.toggle('hidden', page !== 'album');
    document.getElementById('fab-wish').classList.toggle('hidden', page !== 'wishlist');

    var navItems = document.querySelectorAll('.nav-item');
    for (var i = 0; i < navItems.length; i++) {
      navItems[i].classList.toggle('active', navItems[i].dataset.page === page);
    }
  },

  bindEvents() {
    var self = this;
    var navItems = document.querySelectorAll('.nav-item');
    for (var i = 0; i < navItems.length; i++) {
      (function (item) {
        item.addEventListener('click', function () {
          self.switchPage(item.dataset.page);
        });
      })(navItems[i]);
    }
  },

  showToast(message, type) {
    type = type || '';
    var toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = 'toast ' + type + ' show';
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(function () {
      toast.classList.remove('show');
    }, 2000);
  },

  startDataListeners() {
    if (typeof Album !== 'undefined') Album.startListening();
    if (typeof Wishlist !== 'undefined') Wishlist.startListening();
  },

  stopDataListeners() {
    if (typeof Album !== 'undefined') Album.stopListening();
    if (typeof Wishlist !== 'undefined') Wishlist.stopListening();
  }
};

document.addEventListener('DOMContentLoaded', function () {
  App.init();
});