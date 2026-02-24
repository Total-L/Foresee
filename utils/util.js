/**
 * 工具函数
 * 包含日期格式化、时间格式化、敏感词检查等功能
 */

/**
 * 格式化日期
 * @param {Date/string} date 日期对象或日期字符串
 * @param {string} format 格式字符串，默认 'YYYY-MM-DD'
 * @returns {string} 格式化后的日期字符串
 */
function formatDate(date, format = 'YYYY-MM-DD') {
  if (!date) return '';
  
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');
  
  return format
    .replace('YYYY', year)
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
    .replace('ss', seconds);
}

/**
 * 格式化时间（相对时间）
 * @param {Date/string} date 日期对象或日期字符串
 * @returns {string} 相对时间字符串
 */
function formatTime(date) {
  if (!date) return '';
  
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  
  const now = new Date();
  const diff = now - d;
  
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const week = 7 * day;
  
  if (diff < minute) {
    return '刚刚';
  } else if (diff < hour) {
    return Math.floor(diff / minute) + '分钟前';
  } else if (diff < day) {
    return Math.floor(diff / hour) + '小时前';
  } else if (diff < week) {
    return Math.floor(diff / day) + '天前';
  } else {
    return formatDate(d, 'YYYY-MM-DD');
  }
}

/**
 * 检查是否包含敏感词
 * @param {string} content 待检查的内容 {Array} sensitive
 * @paramWords 敏感词数组
 * @returns {boolean} 是否包含敏感词
 */
function checkSensitiveWords(content, sensitiveWords = []) {
  if (!content || !sensitiveWords || sensitiveWords.length === 0) {
    return false;
  }
  
  const lowerContent = content.toLowerCase();
  
  for (const word of sensitiveWords) {
    if (word && lowerContent.includes(word.toLowerCase())) {
      return true;
    }
  }
  
  return false;
}

/**
 * 防抖函数
 * @param {function} fn 要执行的函数
 * @param {number} delay 延迟时间（毫秒）
 * @returns {function} 防抖后的函数
 */
function debounce(fn, delay = 500) {
  let timer = null;
  
  return function(...args) {
    if (timer) clearTimeout(timer);
    
    timer = setTimeout(() => {
      fn.apply(this, args);
    }, delay);
  };
}

/**
 * 节流函数
 * @param {function} fn 要执行的函数
 * @param {number} delay 延迟时间（毫秒）
 * @returns {function} 节流后的函数
 */
function throttle(fn, delay = 500) {
  let lastTime = 0;
  
  return function(...args) {
    const now = Date.now();
    
    if (now - lastTime >= delay) {
      lastTime = now;
      fn.apply(this, args);
    }
  };
}

/**
 * 验证预测内容
 * @param {string} content 预测内容
 * @returns {object} { valid: boolean, message: string }
 */
function validatePredictionContent(content) {
  if (!content || content.trim().length === 0) {
    return { valid: false, message: '预测内容不能为空' };
  }
  
  const len = content.trim().length;
  if (len < 10) {
    return { valid: false, message: '预测内容至少需要10个字' };
  }
  
  if (len > 500) {
    return { valid: false, message: '预测内容不能超过500字' };
  }
  
  return { valid: true, message: '' };
}

/**
 * 验证评论内容
 * @param {string} content 评论内容
 * @returns {object} { valid: boolean, message: string }
 */
function validateCommentContent(content) {
  if (!content || content.trim().length === 0) {
    return { valid: false, message: '评论内容不能为空' };
  }
  
  const len = content.trim().length;
  if (len > 200) {
    return { valid: false, message: '评论内容不能超过200字' };
  }
  
  return { valid: true, message: '' };
}

/**
 * 验证截止时间
 * @param {string} deadline 截止时间（YYYY-MM-DD格式）
 * @returns {object} { valid: boolean, message: string }
 */
function validateDeadline(deadline) {
  if (!deadline) {
    return { valid: false, message: '请选择截止时间' };
  }
  
  const deadlineDate = new Date(deadline);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  if (deadlineDate < today) {
    return { valid: false, message: '截止时间必须晚于今天' };
  }
  
  return { valid: true, message: '' };
}

/**
 * 获取日期字符串（今天或之后的日期）
 * @param {number} daysFromToday 从今天开始的天数
 * @returns {string} YYYY-MM-DD格式的日期字符串
 */
function getDateString(daysFromToday = 0) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  
  return `${year}-${month}-${day}`;
}

module.exports = {
  formatDate,
  formatTime,
  checkSensitiveWords,
  debounce,
  throttle,
  validatePredictionContent,
  validateCommentContent,
  validateDeadline,
  getDateString
};
