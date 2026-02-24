/**
 * 首页（热门榜单）逻辑
 * 
 * 功能：
 * 1. 加载热门预测列表（按点赞数降序）
 * 2. 下拉刷新
 * 3. 点赞功能（防重复）
 * 4. 跳转详情页
 */

// 引入工具函数
const { formatTime } = require('../../utils/util.js');
// 引入云数据库操作模块
const { CloudDB } = require('../../utils/cloudDB.js');

Page({
  data: {
    predictions: [],        // 预测列表
    loading: false,         // 加载状态
    refreshing: false,      // 刷新状态
    openid: '',             // 用户openid
    searchKeyword: '',      // 搜索关键词
    isSearchMode: false     // 是否在搜索模式
  },

  onLoad() {
    // 获取用户openid
    this.setData({
      openid: wx.getStorageSync('openid') || ''
    });
    
    // 加载热门预测
    this.loadHotPredictions();
  },

  onShow() {
    // 每次显示时刷新登录状态
    this.setData({
      openid: wx.getStorageSync('openid') || ''
    });
    
    // 如果不在搜索模式，刷新数据
    if (!this.data.isSearchMode) {
      this.loadHotPredictions();
    }
  },

  // 搜索输入
  onSearchInput(e) {
    this.setData({
      searchKeyword: e.detail.value
    });
  },

  // 执行搜索
  onSearch() {
    const keyword = this.data.searchKeyword.trim();
    if (!keyword) {
      this.setData({ isSearchMode: false });
      this.loadHotPredictions();
      return;
    }
    
    this.setData({ 
      isSearchMode: true,
      loading: true 
    });
    
    this.doSearch(keyword);
  },

  // 取消搜索
  onCancelSearch() {
    this.setData({
      searchKeyword: '',
      isSearchMode: false
    });
    this.loadHotPredictions();
  },

  // 执行搜索
  async doSearch(keyword) {
    const cloudDB = new CloudDB();
    const result = await cloudDB.searchPredictions(keyword, 50);
    
    if (result.success) {
      // 获取点赞状态和评论数
      const predictions = result.data;
      const openid = this.data.openid;
      
      for (let i = 0; i < predictions.length; i++) {
        const item = predictions[i];
        if (openid) {
          const isLiked = await cloudDB.checkLiked(item._id, openid);
          item.isLiked = isLiked;
        }
        const commentResult = await cloudDB.getCommentCount(item._id);
        item.commentCount = commentResult.success ? commentResult.total : 0;
        item.createTime = item.createTime ? new Date(item.createTime) : null;
      }
      
      this.setData({
        predictions: predictions,
        loading: false
      });
    } else {
      this.setData({ loading: false });
    }
  },

  /**
   * 页面下拉刷新
   */
  onPullDownRefresh() {
    this.setData({ refreshing: true });
    this.loadHotPredictions().then(() => {
      wx.stopPullDownRefresh();
      this.setData({ refreshing: false });
    });
  },

  /**
   * 加载热门预测列表
   */
  async loadHotPredictions() {
    if (this.data.loading) return;
    
    this.setData({ loading: true });
    
    const cloudDB = new CloudDB();
    const result = await cloudDB.getHotPredictions(20);
    
    if (result.success) {
      // 检查每条预测的点赞状态和评论数
      const predictions = result.data;
      const openid = this.data.openid;
      
      for (let i = 0; i < predictions.length; i++) {
        const item = predictions[i];
        // 检查用户是否已点赞
        if (openid) {
          const isLiked = await cloudDB.checkLiked(item._id, openid);
          item.isLiked = isLiked;
        }
        // 获取评论数
        const commentResult = await cloudDB.getCommentCount(item._id);
        item.commentCount = commentResult.success ? commentResult.total : 0;
        // 格式化时间
        item.createTime = item.createTime ? new Date(item.createTime) : null;
      }
      
      this.setData({
        predictions: predictions,
        loading: false
      });
    } else {
      this.setData({ loading: false });
      wx.showToast({
        title: '加载失败，请刷新重试',
        icon: 'none'
      });
    }
  },

  /**
   * 跳转预测详情页
   */
  goToDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/detail/detail?id=${id}`
    });
  },

  /**
   * 点赞/取消点赞
   */
  async handleLike(e) {
    const id = e.currentTarget.dataset.id;
    const index = e.currentTarget.dataset.index;
    const openid = this.data.openid;
    
    if (!openid) {
      wx.showModal({
        title: '提示',
        content: '请先登录后点赞',
        showCancel: false
      });
      return;
    }
    
    const cloudDB = new CloudDB();
    const result = await cloudDB.toggleLike(id, openid);
    
    if (result.success) {
      // 更新本地数据
      const predictions = this.data.predictions;
      const item = predictions[index];
      
      if (result.liked) {
        item.isLiked = true;
        item.likeCount = (item.likeCount || 0) + 1;
      } else {
        item.isLiked = false;
        item.likeCount = Math.max((item.likeCount || 0) - 1, 0);
      }
      
      this.setData({
        [`predictions[${index}]`]: item
      });
    } else {
      wx.showToast({
        title: '操作失败，请重试',
        icon: 'none'
      });
    }
  },

  /**
   * 格式化时间（供WXML使用）
   */
  formatTime(time) {
    if (!time) return '';
    return formatTime(time);
  }
});
