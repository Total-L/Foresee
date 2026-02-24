/**
 * 发布预测页面逻辑
 * 
 * 功能：
 * 1. 输入预测内容（10-500字）
 * 2. 选择截止时间
 * 3. 敏感词过滤
 * 4. 提交到云数据库
 */

// 引入工具函数
const { 
  validatePredictionContent, 
  validateDeadline,
  checkSensitiveWords,
  getDateString
} = require('../../utils/util.js');
// 引入云数据库操作模块
const { CloudDB } = require('../../utils/cloudDB.js');

Page({
  data: {
    content: '',           // 预测内容
    deadline: '',          // 截止时间
    errorMsg: '',          // 错误信息
    publishing: false,     // 发布中状态
    showDatePicker: false, // 显示日期选择器
    
    // 日期选择器数据
    years: [],
    months: [],
    days: [],
    datePickerValue: [0, 0, 0],  // 默认选中的日期索引
    
    // 用户信息
    userInfo: null,
    openid: ''
  },

  onLoad() {
    // 初始化日期选择器
    this.initDatePicker();
    
    // 获取用户信息
    this.refreshUserInfo();
    
    // 如果没有用户信息，引导授权
    if (!wx.getStorageSync('userInfo')) {
      this.getUserAuth();
    }
  },

  onShow() {
    // 每次显示时刷新登录状态
    this.refreshUserInfo();
  },

  refreshUserInfo() {
    const userInfo = wx.getStorageSync('userInfo') || null;
    const openid = wx.getStorageSync('openid') || '';
    
    this.setData({
      userInfo: userInfo,
      openid: openid
    });
  },

  /**
   * 获取用户授权
   */
  getUserAuth() {
    const app = getApp();
    
    wx.showModal({
      title: '提示',
      content: '需要授权获取昵称和头像才能发布预测',
      confirmText: '去授权',
      success: (res) => {
        if (res.confirm) {
          app.getUserProfile((userInfo) => {
            this.setData({ userInfo: userInfo });
          });
        }
      }
    });
  },

  /**
   * 初始化日期选择器
   */
  initDatePicker() {
    const years = [];
    const months = [];
    const days = [];
    
    // 生成未来1个月到1年的年份
    const now = new Date();
    const currentYear = now.getFullYear();
    for (let i = currentYear; i <= currentYear + 2; i++) {
      years.push(i);
    }
    
    // 1-12月
    for (let i = 1; i <= 12; i++) {
      months.push(i);
    }
    
    // 1-31日
    for (let i = 1; i <= 31; i++) {
      days.push(i);
    }
    
    // 默认选择明天
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const yearIndex = years.indexOf(tomorrow.getFullYear());
    const monthIndex = tomorrow.getMonth();
    const dayIndex = tomorrow.getDate() - 1;
    
    this.setData({
      years: years,
      months: months,
      days: days,
      datePickerValue: [yearIndex >= 0 ? yearIndex : 0, monthIndex, dayIndex]
    });
  },

  /**
   * 预测内容输入
   */
  onContentInput(e) {
    this.setData({
      content: e.detail.value,
      errorMsg: ''
    });
  },

  /**
   * 显示日期选择器
   */
  showDatePicker() {
    this.setData({ showDatePicker: true });
  },

  /**
   * 隐藏日期选择器
   */
  hideDatePicker() {
    this.setData({ showDatePicker: false });
  },

  /**
   * 日期选择变化
   */
  onDateChange(e) {
    const value = e.detail.value;
    this.setData({
      datePickerValue: value
    });
  },

  /**
   * 确认日期选择
   */
  confirmDate() {
    const value = this.data.datePickerValue;
    const year = this.data.years[value[0]];
    const month = String(this.data.months[value[1]]).padStart(2, '0');
    const day = String(this.data.days[value[2]]).padStart(2, '0');
    
    const deadline = `${year}-${month}-${day}`;
    
    // 验证日期
    const validation = validateDeadline(deadline);
    if (!validation.valid) {
      this.setData({ errorMsg: validation.message });
      return;
    }
    
    this.setData({
      deadline: deadline,
      showDatePicker: false,
      errorMsg: ''
    });
  },

  /**
   * 发布预测
   */
  async handlePublish() {
    const { content, deadline, userInfo, openid, publishing } = this.data;
    
    if (publishing) return;
    
    // 验证登录
    if (!openid) {
      wx.showModal({
        title: '提示',
        content: '请先登录后再发布',
        showCancel: false
      });
      return;
    }
    
    // 验证用户信息
    if (!userInfo) {
      this.getUserAuth();
      return;
    }
    
    // 验证预测内容
    const contentValidation = validatePredictionContent(content);
    if (!contentValidation.valid) {
      this.setData({ errorMsg: contentValidation.message });
      return;
    }
    
    // 验证截止时间
    const deadlineValidation = validateDeadline(deadline);
    if (!deadlineValidation.valid) {
      this.setData({ errorMsg: deadlineValidation.message });
      return;
    }
    
    // 显示加载状态
    this.setData({ publishing: true, errorMsg: '' });
    
    try {
      // 获取敏感词列表并检查
      const app = getApp();
      let sensitiveWords = app.globalData.sensitiveWords;
      
      if (sensitiveWords.length === 0) {
        const cloudDB = new CloudDB();
        sensitiveWords = await cloudDB.getSensitiveWords();
        app.globalData.sensitiveWords = sensitiveWords;
      }
      
      // 检查敏感词
      if (checkSensitiveWords(content, sensitiveWords)) {
        this.setData({ 
          publishing: false,
          errorMsg: '内容包含违规信息，发布失败'
        });
        return;
      }
      
      // 提交到云数据库
      const cloudDB = new CloudDB();
      const result = await cloudDB.addPrediction({
        content: content.trim(),
        author: openid,
        authorName: userInfo.nickName,
        authorAvatar: userInfo.avatarUrl,
        deadline: deadline
      });
      
      if (result.success) {
        wx.showToast({
          title: '发布成功',
          icon: 'success'
        });
        
        // 延迟跳转回首页
        setTimeout(() => {
          wx.switchTab({
            url: '/pages/index/index'
          });
        }, 1500);
      } else {
        this.setData({ 
          publishing: false,
          errorMsg: '云数据库异常，请稍后再试'
        });
      }
    } catch (err) {
      console.error('发布预测失败', err);
      this.setData({ 
        publishing: false,
        errorMsg: '网络出错，请检查网络后重试'
      });
    }
  }
});
