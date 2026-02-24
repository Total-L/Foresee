/**
 * 预测详情页面逻辑
 * 
 * 功能：
 * 1. 显示预测详情
 * 2. 点赞/取消点赞
 * 3. 查看评论列表
 * 4. 发表评论
 */

// 引入工具函数
const { formatTime, validateCommentContent } = require('../../utils/util.js');
// 引入云数据库操作模块
const { CloudDB } = require('../../utils/cloudDB.js');

Page({
  data: {
    id: '',                 // 预测ID
    prediction: null,       // 预测详情
    loading: true,          // 加载状态
    isLiked: false,         // 是否已点赞
    
    // 评论相关
    comments: [],           // 评论列表
    commentContent: '',     // 评论内容
    commentFocus: false,    // 评论输入框焦点
    loadingMore: false,     // 加载更多中
    hasMore: true,          // 是否有更多
    pageSize: 10,           // 每页数量
    
    // 用户信息
    openid: ''
  },

  onLoad(options) {
    const id = options.id;
    
    if (!id) {
      wx.showToast({
        title: '参数错误',
        icon: 'none'
      });
      wx.navigateBack();
      return;
    }
    
    this.setData({
      id: id,
      openid: wx.getStorageSync('openid') || ''
    });
    
    // 加载数据
    this.loadPredictionDetail();
    this.loadComments();
  },

  onShow() {
    // 每次显示时刷新登录状态
    this.setData({
      openid: wx.getStorageSync('openid') || ''
    });
  },

  /**
   * 加载预测详情
   */
  async loadPredictionDetail() {
    const cloudDB = new CloudDB();
    const result = await cloudDB.getPredictionDetail(this.data.id);
    
    if (result.success && result.data) {
      // 格式化时间
      result.data.createTime = result.data.createTime ? new Date(result.data.createTime) : null;
      
      // 检查点赞状态
      let isLiked = false;
      if (this.data.openid) {
        isLiked = await cloudDB.checkLiked(this.data.id, this.data.openid);
      }
      
      // 获取评论数
      const commentResult = await cloudDB.getCommentCount(this.data.id);
      const commentCount = commentResult.success ? commentResult.total : 0;
      
      this.setData({
        prediction: result.data,
        isLiked: isLiked,
        commentCount: commentCount,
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
   * 加载评论列表
   */
  async loadComments(loadMore = false) {
    if (loadMore && !this.data.hasMore) return;
    
    if (loadMore) {
      this.setData({ loadingMore: true });
    }
    
    const cloudDB = new CloudDB();
    const skip = loadMore ? this.data.comments.length : 0;
    const limit = this.data.pageSize;
    
    const result = await cloudDB.getComments(this.data.id, skip, limit);
    
    if (result.success) {
      // 格式化时间
      const comments = result.data.map(item => ({
        ...item,
        createTime: item.createTime ? new Date(item.createTime) : null
      }));
      
      this.setData({
        comments: loadMore ? [...this.data.comments, ...comments] : comments,
        hasMore: comments.length >= limit,
        loadingMore: false
      });
    } else {
      this.setData({ loadingMore: false });
      wx.showToast({
        title: '加载评论失败',
        icon: 'none'
      });
    }
  },

  /**
   * 加载更多评论
   */
  onReachBottom() {
    if (this.data.hasMore && !this.data.loadingMore) {
      this.loadComments(true);
    }
  },

  /**
   * 点赞/取消点赞
   */
  async handleLike() {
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
    const result = await cloudDB.toggleLike(this.data.id, openid);
    
    if (result.success) {
      const prediction = this.data.prediction;
      
      if (result.liked) {
        prediction.likeCount = (prediction.likeCount || 0) + 1;
      } else {
        prediction.likeCount = Math.max((prediction.likeCount || 0) - 1, 0);
      }
      
      this.setData({
        isLiked: result.liked,
        prediction: prediction
      });
    } else {
      wx.showToast({
        title: '操作失败，请重试',
        icon: 'none'
      });
    }
  },

  /**
   * 评论输入
   */
  onCommentInput(e) {
    this.setData({
      commentContent: e.detail.value
    });
  },

  /**
   * 发表评论
   */
  async handleComment() {
    const openid = this.data.openid;
    const userInfo = wx.getStorageSync('userInfo');
    const content = this.data.commentContent.trim();
    
    if (!openid) {
      wx.showModal({
        title: '提示',
        content: '请先登录后评论',
        showCancel: false
      });
      return;
    }
    
    // 验证评论内容
    const validation = validateCommentContent(content);
    if (!validation.valid) {
      wx.showToast({
        title: validation.message,
        icon: 'none'
      });
      return;
    }
    
    // 获取敏感词并检查
    const app = getApp();
    let sensitiveWords = app.globalData.sensitiveWords;
    
    if (sensitiveWords.length === 0) {
      const cloudDB = new CloudDB();
      sensitiveWords = await cloudDB.getSensitiveWords();
      app.globalData.sensitiveWords = sensitiveWords;
    }
    
    // 简单检查敏感词
    const { checkSensitiveWords } = require('../../utils/util.js');
    if (checkSensitiveWords(content, sensitiveWords)) {
      wx.showToast({
        title: '内容包含违规信息',
        icon: 'none'
      });
      return;
    }
    
    // 提交评论
    const cloudDB = new CloudDB();
    const result = await cloudDB.addComment({
      predictionId: this.data.id,
      content: content,
      author: openid,
      authorName: userInfo ? userInfo.nickName : '匿名用户',
      authorAvatar: userInfo ? userInfo.avatarUrl : ''
    });
    
    if (result.success) {
      // 清空输入框
      this.setData({
        commentContent: '',
        commentFocus: false
      });
      
      // 重新加载评论列表
      this.loadComments();
      
      wx.showToast({
        title: '评论成功',
        icon: 'success'
      });
    } else {
      wx.showToast({
        title: '评论失败，请重试',
        icon: 'none'
      });
    }
  },

  /**
   * 格式化时间（供WXML使用）
   */
  formatTime(time) {
    return formatTime(time);
  }
});
