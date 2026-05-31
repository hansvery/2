// ===== 密码登录模块 =====
// 使用 Web Crypto API 对密码进行 SHA-256 哈希
// 首次使用时自动将密码哈希存入 Firebase，后续登录与此比对

var Auth = {
  init: function () {
    var self = this;
    document.getElementById('login-btn').addEventListener('click', function () {
      self.handleLogin();
    });
    document.getElementById('password-input').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') self.handleLogin();
    });
  },

  hashPassword: function (password) {
    var encoder = new TextEncoder();
    var data = encoder.encode(password);
    return crypto.subtle.digest('SHA-256', data).then(function (hashBuffer) {
      var hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    });
  },

  handleLogin: function () {
    var self = this;
    var input = document.getElementById('password-input');
    var btn = document.getElementById('login-btn');
    var errorEl = document.getElementById('login-error');
    var password = input.value.trim();

    if (!password) {
      this.showError('请输入密码');
      input.classList.add('shake');
      setTimeout(function () { input.classList.remove('shake'); }, 500);
      return;
    }

    btn.disabled = true;
    btn.querySelector('.btn-text').textContent = '验证中...';
    errorEl.textContent = '';

    this.hashPassword(password).then(function (hash) {
      var db = getDB();
      var passwordRef = db.ref('settings/password');

      passwordRef.once('value').then(function (snapshot) {
        if (!snapshot.exists()) {
          passwordRef.set(hash).then(function () {
            self.onLoginSuccess();
          }).catch(function (err) {
            self.showError('网络错误，请检查连接');
            self.resetBtn(btn);
          });
        } else if (snapshot.val() === hash) {
          self.onLoginSuccess();
        } else {
          self.onLoginFail();
          self.resetBtn(btn);
        }
      }).catch(function (error) {
        console.error('登录错误:', error);
        self.showError('网络错误，请检查连接');
        self.resetBtn(btn);
      });
    });
  },

  resetBtn: function (btn) {
    btn.disabled = false;
    btn.querySelector('.btn-text').textContent = '进入';
  },

  onLoginSuccess: function () {
    App.saveLoginToken();
    document.getElementById('password-input').value = '';
    document.getElementById('login-error').textContent = '';
    App.showMainScreen();
    App.startDataListeners();
  },

  onLoginFail: function () {
    var input = document.getElementById('password-input');
    this.showError('密码错误，再试试看');
    input.classList.add('shake');
    setTimeout(function () { input.classList.remove('shake'); }, 500);
    input.value = '';
    input.focus();
  },

  showError: function (msg) {
    document.getElementById('login-error').textContent = msg;
  }
};

document.addEventListener('DOMContentLoaded', function () {
  Auth.init();
});