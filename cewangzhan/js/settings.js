// ===== 设置模块 =====
// 修改密码、关于页面、退出登录

var Settings = {
  init: function () {
    var self = this;
    document.getElementById('settings-change-password').addEventListener('click', function () {
      self.openPasswordModal();
    });
    document.getElementById('settings-about').addEventListener('click', function () {
      self.openAboutModal();
    });
    document.getElementById('settings-logout').addEventListener('click', function () {
      self.handleLogout();
    });

    this.bindPasswordModal();
    this.bindAboutModal();
  },

  bindPasswordModal: function () {
    var self = this;
    var modal = document.getElementById('password-modal');
    var closeBtn = document.getElementById('password-close');
    var backdrop = modal.querySelector('.modal-backdrop');
    var submitBtn = document.getElementById('password-submit');

    closeBtn.addEventListener('click', function () { self.closePasswordModal(); });
    backdrop.addEventListener('click', function () { self.closePasswordModal(); });
    submitBtn.addEventListener('click', function () { self.handleChangePassword(); });
  },

  bindAboutModal: function () {
    var modal = document.getElementById('about-modal');
    var closeBtn = document.getElementById('about-close');
    var backdrop = modal.querySelector('.modal-backdrop');

    closeBtn.addEventListener('click', function () { modal.classList.add('hidden'); });
    backdrop.addEventListener('click', function () { modal.classList.add('hidden'); });
  },

  openPasswordModal: function () {
    var modal = document.getElementById('password-modal');
    document.getElementById('old-password-input').value = '';
    document.getElementById('new-password-input').value = '';
    document.getElementById('password-error').textContent = '';
    modal.classList.remove('hidden');
    setTimeout(function () { document.getElementById('old-password-input').focus(); }, 300);
  },

  closePasswordModal: function () {
    document.getElementById('password-modal').classList.add('hidden');
  },

  openAboutModal: function () {
    document.getElementById('about-modal').classList.remove('hidden');
  },

  handleChangePassword: function () {
    var self = this;
    var oldPassword = document.getElementById('old-password-input').value.trim();
    var newPassword = document.getElementById('new-password-input').value.trim();
    var errorEl = document.getElementById('password-error');

    if (!oldPassword) {
      errorEl.textContent = '请输入当前密码';
      return;
    }
    if (!newPassword) {
      errorEl.textContent = '请输入新密码';
      return;
    }
    if (oldPassword === newPassword) {
      errorEl.textContent = '新密码不能与当前密码相同';
      return;
    }
    if (newPassword.length < 3) {
      errorEl.textContent = '新密码至少3位';
      return;
    }

    Auth.hashPassword(oldPassword).then(function (oldHash) {
      Auth.hashPassword(newPassword).then(function (newHash) {
        var db = getDB();
        var passwordRef = db.ref('settings/password');

        passwordRef.once('value').then(function (snapshot) {
          if (snapshot.exists() && snapshot.val() !== oldHash) {
            errorEl.textContent = '当前密码错误';
            return;
          }

          passwordRef.set(newHash).then(function () {
            self.closePasswordModal();
            App.showToast('密码修改成功', 'success');
          }).catch(function (error) {
            errorEl.textContent = '操作失败，请检查网络';
          });
        }).catch(function (error) {
          errorEl.textContent = '操作失败，请检查网络';
        });
      });
    });
  },

  handleLogout: function () {
    if (!confirm('确定要退出登录吗？退出后需要重新输入密码。')) return;

    App.stopDataListeners();
    App.clearLoginToken();
    document.getElementById('password-input').value = '';
    App.showLoginScreen();
    App.showToast('已退出', 'success');
  }
};

document.addEventListener('DOMContentLoaded', function () {
  Settings.init();
});