/**
 * 「预见（Foresee）」微信小程序
 * 入口文件
 * 
 * 【需替换】云环境ID：在 app.js 中搜索 CLOUD_ENV_ID 并替换为实际的云环境ID
 * 【需替换】AppID：在 project.config.json 中替换 appid
 */

// app.js
App({
  onLaunch(options) {
    // 检查基础库版本
    this.checkLibraryVersion();
    
    // 初始化云开发
    this.initCloud();
    
    // 检查登录状态
    this.checkLogin();
  },

  // 检查微信基础库版本
  checkLibraryVersion() {
    const version = wx.getSystemInfoSync().SDKVersion;
    const minVersion = '2.20.0';
    
    if (this.compareVersion(version, minVersion) < 0) {
      wx.showModal({
        title: '提示',
        content: '当前微信版本过低，请更新微信后使用',
        showCancel: false
      });
    }
  },

  // 版本比较
  compareVersion(v1, v2) {
    const v1Parts = v1.split('.');
    const v2Parts = v2.split('.');
    const len = Math.max(v1Parts.length, v2Parts.length);
    
    for (let i = 0; i < len; i++) {
      const num1 = parseInt(v1Parts[i] || 0);
      const num2 = parseInt(v2Parts[i] || 0);
      if (num1 > num2) return 1;
      if (num1 < num2) return -1;
    }
    return 0;
  },

  // 初始化云开发
  initCloud() {
    // 【需替换】请将 CLOUD_ENV_ID 替换为实际的云环境ID
    // 格式：如 cloudbase-xxx 或 foresee-xxx
    const CLOUD_ENV_ID = 'YOUR_CLOUD_ENV_ID'; 
    
    wx.cloud.init({
      env: CLOUD_ENV_ID,
      traceUser: true,
    });
  },

  // 检查登录状态
  checkLogin() {
    const userInfo = wx.getStorageSync('userInfo');
    const openid = wx.getStorageSync('openid');
    
    if (!openid) {
      this.doLogin();
    } else {
      this.globalData.userInfo = userInfo;
      this.globalData.openid = openid;
    }
  },

  // 微信登录获取openid
  doLogin() {
    wx.showLoading({ title: '登录中...' });
    
    wx.cloud.callFunction({
      name: 'login',
      data: {}
    }).then(res => {
      wx.hideLoading();
      console.log('login云函数返回:', res);
      if (res.result && res.result.openid) {
        wx.setStorageSync('openid', res.result.openid);
        this.globalData.openid = res.result.openid;
        console.log('登录成功,openid:', res.result.openid);
      } else {
        console.log('login返回无openid,使用备用方案');
        this.wxLogin();
      }
    }).catch(err => {
      wx.hideLoading();
      console.error('云函数login失败:', err);
      this.wxLogin();
    });
  },

  // 备用登录方案：wx.login
  wxLogin() {
    wx.login({
      success: res => {
        console.log('wx.login成功,code:', res.code);
        wx.setStorageSync('loginCode', res.code);
        wx.showToast({
          title: '登录失败，请重试',
          icon: 'none'
        });
      },
      fail: err => {
        console.error('wx.login失败:', err);
        wx.showToast({
          title: '登录失败，请重试',
          icon: 'none'
        });
      }
    });
  },

  // 获取用户信息（需要授权）
  getUserProfile(callback) {
    wx.getUserProfile({
      desc: '用于完善用户资料',
      success: res => {
        const userInfo = res.userInfo;
        wx.setStorageSync('userInfo', userInfo);
        this.globalData.userInfo = userInfo;
        
        if (callback) callback(userInfo);
      },
      fail: err => {
        console.error('获取用户信息失败', err);
        wx.showToast({
          title: '授权失败',
          icon: 'none'
        });
      }
    });
  },

  // 全局数据
  globalData: {
    userInfo: null,
    openid: null,
    // 敏感词列表（从云数据库动态获取）
    sensitiveWords: []
  },

  // 显示错误提示
  showError(msg) {
    wx.showToast({
      title: msg,
      icon: 'none',
      duration: 2000
    });
  },

  // 显示成功提示
  showSuccess(msg) {
    wx.showToast({
      title: msg,
      icon: 'success',
      duration: 1500
    });
  }
});
