/**
 * 登录云函数
 * 用于获取用户的OpenID
 */

const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  
  console.log('云函数调用,openid:', wxContext.OPENID);
  
  return {
    success: true,
    openid: wxContext.OPENID
  }
};
