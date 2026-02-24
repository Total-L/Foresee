const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

const collections = [
  { name: 'predictions', description: '存储预测内容' },
  { name: 'likes', description: '存储点赞记录' },
  { name: 'comments', description: '存储评论内容' },
  { name: 'sensitive_words', description: '存储敏感词库' }
]

exports.main = async (event, context) => {
  const results = []
  
  for (const col of collections) {
    try {
      await db.createCollection(col.name)
      results.push({ collection: col.name, status: 'success', message: '创建成功' })
    } catch (err) {
      if (err.errCode === -502001) {
        results.push({ collection: col.name, status: 'exists', message: '集合已存在' })
      } else {
        results.push({ collection: col.name, status: 'error', message: err.message })
      }
    }
  }

  return { success: true, results }
}
