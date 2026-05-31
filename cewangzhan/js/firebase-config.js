// ===== Firebase 配置 =====
// ===== 数据库配置位置 =====
// 请按以下步骤获取你的 Firebase 配置：
// 1. 前往 https://console.firebase.google.com/
// 2. 点击「添加项目」创建一个新项目（或使用已有项目）
// 3. 在左侧菜单进入「项目设置」→「常规」
// 4. 在「您的应用」中点击「添加应用」→ 选择 Web（</> 图标）
// 5. 注册应用后，复制生成的 firebaseConfig 对象
// 6. 将下面的 FIREBASE_CONFIG 替换为你自己的配置
// 7. 在 Firebase 控制台左侧「构建」→「Realtime Database」→「创建数据库」
// 8. 选择「测试模式」（允许读写），创建完成后即可使用
// 9. 同样在「构建」→「Storage」→「开始使用」→「测试模式」

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyD**************************",
  authDomain: "your-project.firebaseapp.com",
  databaseURL: "https://your-project-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "your-project",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "000000000000",
  appId: "1:000000000000:web:xxxxxxxxxxxxxxxxxxxx"
};

// ===== 密码设置位置 =====
// 无需在此处设置密码！
// 使用方法：部署并打开网页后，在第一个人输入框中输入的密码会自动设置为共享密码（SHA-256哈希后存储在 Firebase）
// 第二个人需要输入相同的密码才能登录
// 密码存储路径：Firebase Realtime Database → settings/password

var firebaseApp = null;
var firebaseDB = null;
var firebaseStorage = null;

function initFirebase() {
  try {
    firebaseApp = firebase.initializeApp(FIREBASE_CONFIG);
    firebaseDB = firebase.database();
    firebaseStorage = firebase.storage();
    return true;
  } catch (error) {
    console.error('Firebase 初始化失败:', error);
    return false;
  }
}

function getDB() {
  return firebaseDB;
}

function getStorage() {
  return firebaseStorage;
}