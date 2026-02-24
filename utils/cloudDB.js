/**
 * 云数据库操作模块
 * 封装常用的数据库操作方法
 */

const DB_NAME = {
  PREDICTIONS: 'predictions',  // 预测集合
  LIKES: 'likes',              // 点赞记录集合
  COMMENTS: 'comments',         // 评论集合
  SENSITIVE_WORDS: 'sensitive_words', // 敏感词集合
  USERS: 'users'               // 用户信息集合
};

class CloudDB {
  constructor() {
    this.db = wx.cloud.database();
    this._ = wx.cloud.database().command;
  }

  /**
   * 获取敏感词列表（从云数据库动态获取）
   */
  async getSensitiveWords() {
    try {
      const result = await this.db.collection(DB_NAME.SENSITIVE_WORDS)
        .where({
          status: 1
        })
        .get();
      
      return result.data.map(item => item.word);
    } catch (err) {
      console.error('获取敏感词失败', err);
      return [];
    }
  }

  /**
   * 添加预测
   */
  async addPrediction(data) {
    try {
      const result = await this.db.collection(DB_NAME.PREDICTIONS).add({
        data: {
          content: data.content,
          author: data.author,
          authorName: data.authorName,
          authorAvatar: data.authorAvatar,
          createTime: this.db.serverDate(),
          deadline: data.deadline,
          likeCount: 0,
          isFulfilled: false
        }
      });
      return { success: true, _id: result._id };
    } catch (err) {
      console.error('添加预测失败', err);
      return { success: false, error: err };
    }
  }

  /**
   * 获取热门预测列表
   * @param {number} limit 获取数量，默认20
   */
  async getHotPredictions(limit = 20) {
    
    try {
      const result = await this.db.collection(DB_NAME.PREDICTIONS)
        .orderBy('likeCount', 'desc')
        .limit(limit)
        .get();
      
      return { success: true, data: result.data };
    } catch (err) {
      console.error('获取热门预测失败', err);
      return { success: false, error: err };
    }
  }

  /**
   * 搜索预测
   * @param {string} keyword 搜索关键词
   * @param {number} limit 获取数量，默认20
   */
  async searchPredictions(keyword, limit = 20) {
    
    try {
      const result = await this.db.collection(DB_NAME.PREDICTIONS)
        .where({
          content: {
            $regex: keyword,
            $options: 'i'
          }
        })
        .orderBy('likeCount', 'desc')
        .limit(limit)
        .get();
      
      return { success: true, data: result.data };
    } catch (err) {
      console.error('搜索预测失败', err);
      return { success: false, error: err };
    }
  }

  /**
   * 获取预测详情
   * @param {string} id 预测ID
   */
  async getPredictionDetail(id) {
    
    try {
      const result = await this.db.collection(DB_NAME.PREDICTIONS)
        .doc(id)
        .get();
      
      return { success: true, data: result.data };
    } catch (err) {
      console.error('获取预测详情失败', err);
      return { success: false, error: err };
    }
  }

  /**
   * 获取用户的预测列表
   * @param {string} authorOpenid 用户OpenID
   */
  async getUserPredictions(authorOpenid) {
    
    try {
      const result = await this.db.collection(DB_NAME.PREDICTIONS)
        .where({
          author: authorOpenid
        })
        .orderBy('createTime', 'desc')
        .get();
      
      return { success: true, data: result.data };
    } catch (err) {
      console.error('获取用户预测列表失败', err);
      return { success: false, error: err };
    }
  }

  /**
   * 点赞/取消点赞预测
   * @param {string} predictionId 预测ID
   * @param {string} userId 用户OpenID
   */
  async toggleLike(predictionId, userId) {
    
    try {
      // 检查是否已点赞
      const likeResult = await this.db.collection(DB_NAME.LIKES)
        .where({
          predictionId: predictionId,
          userId: userId
        })
        .get();

      if (likeResult.data && likeResult.data.length > 0) {
        // 已点赞，取消点赞
        await this.db.collection(DB_NAME.LIKES).doc(likeResult.data[0]._id).remove();
        
        // 减少点赞数
        await this.db.collection(DB_NAME.PREDICTIONS).doc(predictionId).update({
          data: {
            likeCount: this._.inc(-1)
          }
        });
        
        return { success: true, liked: false };
      } else {
        // 未点赞，添加点赞
        await this.db.collection(DB_NAME.LIKES).add({
          data: {
            predictionId: predictionId,
            userId: userId,
            createTime: this.db.serverDate()
          }
        });
        
        // 增加点赞数
        await this.db.collection(DB_NAME.PREDICTIONS).doc(predictionId).update({
          data: {
            likeCount: this._.inc(1)
          }
        });
        
        return { success: true, liked: true };
      }
    } catch (err) {
      console.error('点赞操作失败', err);
      return { success: false, error: err };
    }
  }

  /**
   * 检查用户是否已点赞
   * @param {string} predictionId 预测ID
   * @param {string} userId 用户OpenID
   */
  async checkLiked(predictionId, userId) {
    
    try {
      const result = await this.db.collection(DB_NAME.LIKES)
        .where({
          predictionId: predictionId,
          userId: userId
        })
        .get();
      
      return result.data && result.data.length > 0;
    } catch (err) {
      console.error('检查点赞状态失败', err);
      return false;
    }
  }

  /**
   * 获取用户点赞的预测列表
   * @param {string} userId 用户OpenID
   */
  async getUserLikedPredictions(userId) {
    
    try {
      // 先获取用户的点赞记录
      const likeResult = await this.db.collection(DB_NAME.LIKES)
        .where({
          userId: userId
        })
        .orderBy('createTime', 'desc')
        .get();

      if (!likeResult.data || likeResult.data.length === 0) {
        return { success: true, data: [] };
      }

      // 获取对应的预测详情
      const predictions = [];
      for (const like of likeResult.data) {
        const predResult = await this.db.collection(DB_NAME.PREDICTIONS)
          .doc(like.predictionId)
          .get();
        
        if (predResult.data) {
          predictions.push(predResult.data);
        }
      }

      return { success: true, data: predictions };
    } catch (err) {
      console.error('获取用户点赞列表失败', err);
      return { success: false, error: err };
    }
  }

  /**
   * 添加评论
   */
  async addComment(data) {
    
    try {
      const result = await this.db.collection(DB_NAME.COMMENTS).add({
        data: {
          predictionId: data.predictionId,
          content: data.content,
          author: data.author,
          authorName: data.authorName,
          authorAvatar: data.authorAvatar,
          createTime: this.db.serverDate()
        }
      });

      // 增加评论数
      await this.db.collection(DB_NAME.PREDICTIONS).doc(data.predictionId).update({
        data: {
          commentCount: this._.inc(1)
        }
      });

      return { success: true, _id: result._id };
    } catch (err) {
      console.error('添加评论失败', err);
      return { success: false, error: err };
    }
  }

  /**
   * 获取预测的评论列表
   * @param {string} predictionId 预测ID
   * @param {number} skip 跳过数量
   * @param {number} limit 限制数量，默认10
   */
  async getComments(predictionId, skip = 0, limit = 10) {
    
    try {
      const result = await this.db.collection(DB_NAME.COMMENTS)
        .where({
          predictionId: predictionId
        })
        .orderBy('createTime', 'desc')
        .skip(skip)
        .limit(limit)
        .get();
      
      return { success: true, data: result.data };
    } catch (err) {
      console.error('获取评论列表失败', err);
      return { success: false, error: err };
    }
  }

  /**
   * 获取预测的评论数量
   * @param {string} predictionId 预测ID
   */
  async getCommentCount(predictionId) {
    
    try {
      const result = await this.db.collection(DB_NAME.COMMENTS)
        .where({
          predictionId: predictionId
        })
        .count();
      
      return { success: true, total: result.total };
    } catch (err) {
      console.error('获取评论数量失败', err);
      return { success: false, error: err };
    }
  }
}

module.exports = {
  CloudDB,
  DB_NAME
};
