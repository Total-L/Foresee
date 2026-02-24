# 预见（Foresee）

一个基于微信云开发的轻量化预测社区小程序。

## 功能特性

- 🏠 **热门榜单** - 查看最受欢迎的预测
- 📝 **发布预测** - 发布你的预测观点
- 👍 **点赞互动** - 支持点赞/取消点赞
- 💬 **评论功能** - 与预测者互动
- 🔍 **搜索功能** - 搜索感兴趣的内容
- 👤 **个人中心** - 管理我的发布和点赞

## 技术栈

- 微信原生小程序（WXML/WXSS/JS）
- 微信云开发（云数据库 + 云函数）
- WeUI 组件库

## 项目结构

```
Foresee/
├── cloudfunctions/    # 云函数
│   ├── login/         # 登录云函数
│   └── initDb/        # 数据库初始化云函数
├── images/            # 图片资源
├── pages/             # 页面
│   ├── index/         # 首页（热门榜单）
│   ├── publish/       # 发布预测
│   ├── detail/        # 预测详情
│   └── profile/       # 个人中心
├── utils/             # 工具函数
├── app.js             # 小程序入口
├── app.json           # 小程序配置
└── app.wxss           # 全局样式
```

## 快速开始

1. 克隆项目
2. 在微信开发者工具中打开项目
3. 替换以下配置：
   - `project.config.json` 中的 `appid`
   - `app.js` 中的云环境ID
4. 上传部署云函数：`login` 和 `initDb`
5. 在云开发控制台创建数据库集合（或调用 initDb 云函数）

## 云开发配置

- 需开通微信云开发
- 创建集合：`predictions`、`likes`、`comments`、`sensitive_words`
- 配置集合权限为「所有用户可读，创建者可读写」

## License

MIT
