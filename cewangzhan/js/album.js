// ===== 相册模块 =====
// 照片上传到 Firebase Storage，元数据存储在 Realtime Database
// 通过 on('value') 实现实时同步

var Album = {
  listenerRef: null,
  uploadFile: null,
  _unsubscribe: null,

  init: function () {
    this.bindUploadModal();
    this.bindPhotoDetailModal();
  },

  bindUploadModal: function () {
    var self = this;
    var fabUpload = document.getElementById('fab-upload');
    var modal = document.getElementById('upload-modal');
    var closeBtn = document.getElementById('upload-close');
    var backdrop = modal.querySelector('.modal-backdrop');
    var preview = document.getElementById('upload-preview');
    var placeholder = document.getElementById('upload-placeholder');
    var previewImg = document.getElementById('upload-preview-img');
    var fileInput = document.getElementById('upload-file-input');
    var noteInput = document.getElementById('upload-note');
    var submitBtn = document.getElementById('upload-submit');

    fabUpload.addEventListener('click', function () { self.openUploadModal(); });
    closeBtn.addEventListener('click', function () { self.closeUploadModal(); });
    backdrop.addEventListener('click', function () { self.closeUploadModal(); });
    preview.addEventListener('click', function () { fileInput.click(); });

    fileInput.addEventListener('change', function (e) {
      var file = e.target.files[0];
      if (file) {
        if (file.size > 10 * 1024 * 1024) {
          App.showToast('照片不能超过 10MB', 'error');
          fileInput.value = '';
          return;
        }
        self.uploadFile = file;
        var reader = new FileReader();
        reader.onload = function (ev) {
          previewImg.src = ev.target.result;
          previewImg.classList.remove('hidden');
          placeholder.classList.add('hidden');
          submitBtn.disabled = false;
        };
        reader.readAsDataURL(file);
      }
    });

    noteInput.addEventListener('input', function () {
      submitBtn.disabled = !self.uploadFile;
    });

    submitBtn.addEventListener('click', function () { self.handleUpload(); });
  },

  bindPhotoDetailModal: function () {
    var self = this;
    var modal = document.getElementById('photo-detail-modal');
    var closeBtn = document.getElementById('photo-detail-close');
    var backdrop = modal.querySelector('.modal-backdrop');
    var deleteBtn = document.getElementById('photo-detail-delete');

    closeBtn.addEventListener('click', function () { self.closePhotoDetail(); });
    backdrop.addEventListener('click', function () { self.closePhotoDetail(); });

    deleteBtn.addEventListener('click', function () {
      var albumId = modal.dataset.albumId;
      if (albumId) self.deletePhoto(albumId);
    });
  },

  openUploadModal: function () {
    var modal = document.getElementById('upload-modal');
    modal.classList.remove('hidden');
    document.getElementById('upload-note').value = '';
    document.getElementById('upload-file-input').value = '';
    document.getElementById('upload-preview-img').classList.add('hidden');
    document.getElementById('upload-placeholder').classList.remove('hidden');
    document.getElementById('upload-submit').disabled = true;
    document.getElementById('upload-progress').classList.add('hidden');
    this.uploadFile = null;
  },

  closeUploadModal: function () {
    document.getElementById('upload-modal').classList.add('hidden');
  },

  handleUpload: function () {
    var self = this;
    if (!this.uploadFile) return;

    var submitBtn = document.getElementById('upload-submit');
    var progressDiv = document.getElementById('upload-progress');
    var progressFill = document.getElementById('progress-fill');
    var progressText = document.getElementById('progress-text');
    var note = document.getElementById('upload-note').value.trim();

    submitBtn.disabled = true;
    progressDiv.classList.remove('hidden');

    try {
      var timestamp = Date.now();
      var fileName = 'albums/' + timestamp + '_' + this.uploadFile.name;
      var fileRef = firebaseStorage.ref(fileName);
      var uploadTask = fileRef.put(this.uploadFile);

      uploadTask.on('state_changed',
        function (snapshot) {
          var progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          progressFill.style.width = progress + '%';
          progressText.textContent = '上传中 ' + Math.round(progress) + '%';
        },
        function (error) {
          console.error('上传失败:', error);
          App.showToast('上传失败，请重试', 'error');
          self.closeUploadModal();
        },
        function () {
          uploadTask.snapshot.ref.getDownloadURL().then(function (downloadURL) {
            self.saveAlbumToDB(downloadURL, note, timestamp);
            progressDiv.classList.add('hidden');
            self.closeUploadModal();
            App.showToast('上传成功', 'success');
          });
        }
      );
    } catch (error) {
      console.error('上传错误:', error);
      App.showToast('上传失败，请重试', 'error');
      progressDiv.classList.add('hidden');
      submitBtn.disabled = false;
    }
  },

  saveAlbumToDB: function (imageUrl, note, createdAt) {
    var db = getDB();
    var newRef = db.ref('albums').push();
    newRef.set({
      imageUrl: imageUrl,
      note: note,
      createdAt: createdAt,
      author: App.state.deviceId
    });
  },

  openPhotoDetail: function (albumId, data) {
    var modal = document.getElementById('photo-detail-modal');
    modal.dataset.albumId = albumId;
    document.getElementById('photo-detail-img').src = data.imageUrl;
    document.getElementById('photo-detail-note').textContent = data.note || '';
    document.getElementById('photo-detail-date').textContent = this.formatDate(data.createdAt);
    modal.classList.remove('hidden');
  },

  closePhotoDetail: function () {
    document.getElementById('photo-detail-modal').classList.add('hidden');
  },

  deletePhoto: function (albumId) {
    var self = this;
    if (!confirm('确定要删除这张照片吗？')) return;

    var db = getDB();
    var albumRef = db.ref('albums/' + albumId);

    albumRef.once('value').then(function (snapshot) {
      if (snapshot.exists()) {
        var data = snapshot.val();
        if (data.imageUrl && data.imageUrl.indexOf('firebasestorage') !== -1) {
          try {
            var urlObj = new URL(data.imageUrl);
            var pathPart = urlObj.pathname.split('/o/')[1];
            if (pathPart) {
              var filePath = decodeURIComponent(pathPart.split('?')[0]);
              firebaseStorage.ref(filePath).delete().catch(function (e) {
                console.warn('删除文件失败（可能已删除）');
              });
            }
          } catch (e) {
            console.warn('解析URL失败:', e);
          }
        }
      }

      albumRef.remove().then(function () {
        self.closePhotoDetail();
        App.showToast('已删除', 'success');
      }).catch(function (error) {
        console.error('删除失败:', error);
        App.showToast('删除失败', 'error');
      });
    });
  },

  startListening: function () {
    var self = this;
    var db = getDB();
    var albumsRef = db.ref('albums');

    this._unsubscribe = function () {
      albumsRef.off('value');
    };

    albumsRef.on('value', function (snapshot) {
      self.renderAlbums(snapshot.val());
    }, function (error) {
      console.error('相册监听错误:', error);
    });
  },

  stopListening: function () {
    if (this._unsubscribe) {
      this._unsubscribe();
      this._unsubscribe = null;
    }
  },

  renderAlbums: function (data) {
    var list = document.getElementById('album-list');
    var empty = document.getElementById('album-empty');
    var loading = document.getElementById('album-loading');
    var countEl = document.getElementById('album-count');

    loading.classList.add('hidden');

    if (!data) {
      list.innerHTML = '';
      list.appendChild(empty);
      empty.classList.remove('hidden');
      countEl.textContent = '0 个回忆';
      return;
    }

    var self = this;
    var entries = Object.entries(data).sort(function (a, b) {
      return b[1].createdAt - a[1].createdAt;
    });

    countEl.textContent = entries.length + ' 个回忆';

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
      var isMe = item.author === App.state.deviceId;
      return '<div class="album-item" data-id="' + id + '">' +
        '<div class="album-dot"></div>' +
        '<div class="album-card">' +
        '<img class="album-image" src="' + self.escapeHtml(item.imageUrl) + '" alt="照片" loading="lazy">' +
        '<div class="album-info">' +
        (item.note ? '<p class="album-note">' + self.escapeHtml(item.note) + '</p>' : '') +
        '<div class="album-meta">' +
        '<span class="album-date">' + self.formatDate(item.createdAt) + '</span>' +
        '<span class="album-author">' + (isMe ? '我' : 'TA') + '</span>' +
        '</div></div></div></div>';
    }).join('');

    var cards = list.querySelectorAll('.album-card');
    cards.forEach(function (card, index) {
      var albumItem = card.closest('.album-item');
      var id = albumItem.dataset.id;
      card.style.animationDelay = (index * 0.06) + 's';
      card.addEventListener('click', function () {
        self.openPhotoDetail(id, data[id]);
      });
    });
  },

  formatDate: function (timestamp) {
    var date = new Date(timestamp);
    var now = new Date();
    var diff = now - date;
    var oneDay = 24 * 60 * 60 * 1000;

    var timeStr = date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });

    if (diff < oneDay && date.getDate() === now.getDate()) {
      return '今天 ' + timeStr;
    } else if (diff < 2 * oneDay && date.getDate() === now.getDate() - 1) {
      return '昨天 ' + timeStr;
    } else if (diff < 7 * oneDay) {
      var days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
      return days[date.getDay()] + ' ' + timeStr;
    }

    var year = date.getFullYear();
    var month = String(date.getMonth() + 1).padStart(2, '0');
    var day = String(date.getDate()).padStart(2, '0');

    if (year === now.getFullYear()) {
      return month + '月' + day + '日 ' + timeStr;
    }
    return year + '年' + month + '月' + day + '日';
  },

  escapeHtml: function (str) {
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
};

document.addEventListener('DOMContentLoaded', function () {
  Album.init();
});