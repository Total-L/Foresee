/**
 * 我的页面逻辑
 * 
 * 功能：
 * 1. 显示用户信息
 * 2. 用户授权
 * 3. 我的发布列表
 * 4. 我的点赞列表
 * 5. 标签页切换
 */

// 引入工具函数
const { formatTime } = require('../../utils/util.js');
// 引入云数据库操作模块
const { CloudDB } = require('../../utils/cloudDB.js');

Page({
  data: {
    // 用户信息
    userInfo: null,
    openid: '',
    
    // 标签页
    tabs: [
      { title: '我的发布' },
      { title: '我的点赞' }
    ],
    activeIndex: 0,
    scrollLeft: 0,
    
    // 数据
    myPredictions: [],       // 我的发布
    likedPredictions: [],   // 我的点赞
    
    // 状态
    loading: false
  },

  onLoad() {
    // 获取用户信息
    const userInfo = wx.getStorageSync('userInfo');
    const openid = wx.getStorageSync('openid');
    
    this.setData({
      userInfo: userInfo,
      openid: openid
    });
  },

  onShow() {
    // 每次显示时刷新数据
    if (this.data.openid) {
      this.loadData();
    }
  },

  /**
   * 加载数据
   */
  loadData() {
    if (this.data.activeIndex === 0) {
      this.loadMyPredictions();
    } else {
      this.loadLikedPredictions();
    }
  },

  /**
   * 标签页切换
   */
  onTabClick(e) {
    const index = e.currentTarget.dataset.index;
    
    this.setData({
      activeIndex: index,
      scrollLeft: index * 100
    });
    
    // 加载对应数据
    if (index === 0 && this.data.myPredictions.length === 0) {
      this.loadMyPredictions();
    } else if (index === 1 && this.data.likedPredictions.length === 0) {
      this.loadLikedPredictions();
    }
  },

  /**
   * 获取用户授权
   */
  getUserAuth() {
    const app = getApp();
    
    if (this.data.userInfo) return;
    
    app.getUserProfile((userInfo) => {
      this.setData({ userInfo: userInfo });
    });
  },

  /**
   * 加载我的发布
   */
  async loadMyPredictions() {
    if (!this.data.openid) return;
    
    this.setData({ loading: true });
    
    const cloudDB = new CloudDB();
    const result = await cloudDB.getUserPredictions(this.data.openid);
    
    if (result.success) {
      // 格式化时间
      const predictions = result.data.map(item => ({
        ...item,
        createTime: item.createTime ? new Date(item.createTime) : null
      }));
      
      this.setData({
        myPredictions: predictions,
        loading: false
      });
    } else {
      this.setData({ loading: false });
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    }
  },

  /**
   * 加载我的点赞
   */
  async loadLikedPredictions() {
    if (!this.data.openid) return;
    
    this.setData({ loading: true });
    
    const cloudDB = new CloudDB();
    const result = await cloudDB.getUserLikedPredictions(this.data.openid);
    
    if (result.success) {
      // 格式化时间
      const predictions = result.data.map(item => ({
        ...item,
        createTime: item.createTime ? new Date(item.createTime) : null
      }));
      
      this.setData({
        likedPredictions: predictions,
        loading: false
      });
    } else {
      this.setData({ loading: false });
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    }
  },

  /**
   * 跳转预测详情
   */
  goToDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/detail/detail?id=${id}`
    });
  },

  /**
   * 去发布
   */
  goToPublish() {
    wx.switchTab({
      url: '/pages/publish/publish'
    });
  },

  /**
   * 去首页
   */
  goToIndex() {
    wx.switchTab({
      url: '/pages/index/index'
    });
  },

  /**
   * 显示关于
   */
  showAbout() {
    wx.showModal({
      title: '关于我们',
      content: '预见（Foresee）\n一个轻量化预测社区\n\n版本：1.0.0',
      showCancel: false
    });
  },

  /**
   * 格式化时间（供WXML使用）
   */
  formatTime(time) {
    return formatTime(time);
  }
});
