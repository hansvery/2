// ===== 愿望清单模块 =====
// 愿望数据存储在 Realtime Database，通过 on('value') 实时同步
// 支持添加、编辑、删除、标记完成/未完成

var Wishlist = {
  editId: null,
  _unsubscribe: null,

  init: function () {
    this.bindWishModal();
    this.bindFab();
  },

  bindFab: function () {
    var self = this;
    document.getElementById('fab-wish').addEventListener('click', function () {
      self.openAddModal();
    });
  },

  bindWishModal: function () {
    var self = this;
    var modal = document.getElementById('wish-modal');
    var closeBtn = document.getElementById('wish-close');
    var backdrop = modal.querySelector('.modal-backdrop');
    var submitBtn = document.getElementById('wish-submit');
    var input = document.getElementById('wish-input');

    closeBtn.addEventListener('click', function () { self.closeModal(); });
    backdrop.addEventListener('click', function () { self.closeModal(); });

    input.addEventListener('input', function () {
      submitBtn.disabled = !input.value.trim();
    });

    submitBtn.addEventListener('click', function () { self.handleSubmit(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && input.value.trim()) self.handleSubmit();
    });
  },

  openAddModal: function () {
    var modal = document.getElementById('wish-modal');
    var input = document.getElementById('wish-input');
    var submitBtn = document.getElementById('wish-submit');
    var title = document.getElementById('wish-modal-title');

    this.editId = null;
    title.textContent = '添加愿望';
    input.value = '';
    submitBtn.disabled = true;
    modal.classList.remove('hidden');
    setTimeout(function () { input.focus(); }, 300);
  },

  openEditModal: function (id, data) {
    var modal = document.getElementById('wish-modal');
    var input = document.getElementById('wish-input');
    var submitBtn = document.getElementById('wish-submit');
    var title = document.getElementById('wish-modal-title');

    this.editId = id;
    title.textContent = '编辑愿望';
    input.value = data.title || '';
    submitBtn.disabled = false;
    modal.classList.remove('hidden');
    setTimeout(function () { input.focus(); }, 300);
  },

  closeModal: function () {
    document.getElementById('wish-modal').classList.add('hidden');
    this.editId = null;
  },

  handleSubmit: function () {
    var self = this;
    var input = document.getElementById('wish-input');
    var title = input.value.trim();
    if (!title) return;

    var db = getDB();

    if (this.editId) {
      var wishRef = db.ref('wishlist/' + this.editId);
      wishRef.once('value').then(function (snapshot) {
        if (snapshot.exists()) {
          wishRef.update({
            title: title,
            updatedAt: Date.now()
          }).then(function () {
            self.closeModal();
            App.showToast('已修改', 'success');
          }).catch(function (error) {
            App.showToast('操作失败，请重试', 'error');
          });
        }
      });
    } else {
      var newRef = db.ref('wishlist').push();
      newRef.set({
        title: title,
        completed: false,
        createdAt: Date.now(),
        updatedAt: Date.now()
      }).then(function () {
        self.closeModal();
        App.showToast('已添加', 'success');
      }).catch(function (error) {
        App.showToast('操作失败，请重试', 'error');
      });
    }
  },

  toggleComplete: function (id, completed) {
    var db = getDB();
    db.ref('wishlist/' + id).update({
      completed: !completed,
      updatedAt: Date.now()
    }).catch(function (error) {
      console.error('标记失败:', error);
      App.showToast('操作失败', 'error');
    });
  },

  deleteWish: function (id) {
    if (!confirm('确定要删除这个愿望吗？')) return;

    var db = getDB();
    db.ref('wishlist/' + id).remove().then(function () {
      App.showToast('已删除', 'success');
    }).catch(function (error) {
      console.error('删除失败:', error);
      App.showToast('删除失败', 'error');
    });
  },

  startListening: function () {
    var self = this;
    var db = getDB();
    var wishlistRef = db.ref('wishlist');

    this._unsubscribe = function () {
      wishlistRef.off('value');
    };

    wishlistRef.on('value', function (snapshot) {
      self.renderWishlist(snapshot.val());
    }, function (error) {
      console.error('愿望清单监听错误:', error);
    });
  },

  stopListening: function () {
    if (this._unsubscribe) {
      this._unsubscribe();
      this._unsubscribe = null;
    }
  },

  renderWishlist: function (data) {
    var list = document.getElementById('wishlist-list');
    var empty = document.getElementById('wishlist-empty');
    var statsEl = document.getElementById('wishlist-stats');
    var self = this;

    if (!data) {
      list.innerHTML = '';
      list.appendChild(empty);
      empty.classList.remove('hidden');
      statsEl.textContent = '0 个愿望 · 0 个已实现';
      return;
    }

    var entries = Object.entries(data).sort(function (a, b) {
      return b[1].createdAt - a[1].createdAt;
    });

    var completedCount = entries.filter(function (entry) {
      return entry[1].completed;
    }).length;
    statsEl.textContent = entries.length + ' 个愿望 · ' + completedCount + ' 个已实现';

    if (entries.length === 0) {
      list.innerHTML = '';
      list.appendChild(empty);
      empty.classList.remove('hidden');
      return;
    }

    empty.classList.add('hidden');

    list.innerHTML = entries.map(function (entry) {
      var id = entry[0];
      var item = entry[1];
      return '<div class="wishlist-item' + (item.completed ? ' completed' : '') + '" data-id="' + id + '">' +
        '<div class="wishlist-check">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">' +
        '<path d="M20 6L9 17l-5-5"/></svg></div>' +
        '<div class="wishlist-content">' +
        '<div class="wishlist-title">' + self.escapeHtml(item.title) + '</div>' +
        '<div class="wishlist-date">' + self.formatDate(item.createdAt) + '</div></div>' +
        '<div class="wishlist-actions">' +
        '<button class="wishlist-action-btn edit" title="编辑">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
        '<path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>' +
        '<path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>' +
        '<button class="wishlist-action-btn delete" title="删除">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
        '<path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14"/></svg></button>' +
        '</div></div>';
    }).join('');

    var items = list.querySelectorAll('.wishlist-item');
    items.forEach(function (item, index) {
      item.style.animationDelay = (index * 0.05) + 's';
      var id = item.dataset.id;
      var itemData = data[id];

      item.querySelector('.wishlist-check').addEventListener('click', function (e) {
        e.stopPropagation();
        self.toggleComplete(id, itemData.completed);
      });

      var editBtn = item.querySelector('.wishlist-action-btn.edit');
      if (editBtn) {
        editBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          self.openEditModal(id, itemData);
        });
      }

      var deleteBtn = item.querySelector('.wishlist-action-btn.delete');
      if (deleteBtn) {
        deleteBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          self.deleteWish(id);
        });
      }

      self.bindSwipeDelete(item, id);
    });
  },

  bindSwipeDelete: function (item, id) {
    var self = this;
    var startX = 0;
    var currentX = 0;
    var isDragging = false;
    var deleteBgEl = null;

    item.addEventListener('touchstart', function (e) {
      startX = e.touches[0].clientX;
      isDragging = false;
    }, { passive: true });

    item.addEventListener('touchmove', function (e) {
      currentX = e.touches[0].clientX;
      var diff = startX - currentX;

      if (diff > 10 && !isDragging) {
        isDragging = true;
      }

      if (isDragging) {
        if (diff > 0 && diff < 120) {
          if (!deleteBgEl) {
            deleteBgEl = document.createElement('div');
            deleteBgEl.className = 'wishlist-delete-bg';
            deleteBgEl.textContent = '删除';
            item.appendChild(deleteBgEl);
          }
          item.style.transform = 'translateX(' + (-Math.min(diff, 80)) + 'px)';
          item.style.transition = 'none';
        }
      }
    }, { passive: true });

    item.addEventListener('touchend', function () {
      item.style.transition = 'transform 0.3s ease';
      var diff = startX - currentX;

      if (isDragging && diff > 60) {
        item.style.transform = 'translateX(-80px)';
        if (!deleteBgEl) {
          deleteBgEl = document.createElement('div');
          deleteBgEl.className = 'wishlist-delete-bg';
          deleteBgEl.textContent = '删除';
          item.appendChild(deleteBgEl);
        }
        deleteBgEl.addEventListener('click', function (e) {
          e.stopPropagation();
          self.deleteWish(id);
        });
      } else {
        item.style.transform = 'translateX(0)';
        setTimeout(function () {
          if (deleteBgEl && item.contains(deleteBgEl)) {
            deleteBgEl.remove();
            deleteBgEl = null;
          }
        }, 300);
      }

      isDragging = false;
      startX = 0;
      currentX = 0;
    });
  },

  formatDate: function (timestamp) {
    var date = new Date(timestamp);
    var now = new Date();
    var d = date.getDate();
    var m = date.getMonth();
    var y = date.getFullYear();

    if (y === now.getFullYear() && m === now.getMonth() && d === now.getDate()) {
      return '今天';
    }

    var yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    if (y === yesterday.getFullYear() && m === yesterday.getMonth() && d === yesterday.getDate()) {
      return '昨天';
    }

    if (y === now.getFullYear()) {
      return (m + 1) + '月' + d + '日';
    }
    return y + '年' + (m + 1) + '月' + d + '日';
  },

  escapeHtml: function (str) {
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
};

document.addEventListener('DOMContentLoaded', function () {
  Wishlist.init();
});