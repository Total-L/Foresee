# 「预见（Foresee）」微信小程序 - 部署指南

## 一、环境准备

### 1.1 必备条件
- 微信开发者工具（最新版本）
- 已注册的微信小程序账号
- 已开通云开发的微信小程序

### 1.2 需要替换的配置

| 文件 | 配置项 | 说明 |
|------|--------|------|
| `app.js` | `CLOUD_ENV_ID` | 云环境ID，格式如：`foresee-xxx` |
| `project.config.json` | `appid` | 你的小程序AppID |
| `app.json` | tabBar图标 | 需要添加4个图标文件 |

---

## 二、云开发配置

### 2.1 开通云开发
1. 打开微信开发者工具
2. 点击「云开发」按钮
3. 创建云开发环境（选择「按量付费」或「包年包月」）
4. 记录云环境ID（格式：`foresee-xxx`）

### 2.2 创建数据库集合

在云开发控制台 → 数据库中，创建以下集合：

| 集合名称 | 用途 |
|----------|------|
| `predictions` | 存储预测内容 |
| `likes` | 存储点赞记录 |
| `comments` | 存储评论内容 |
| `sensitive_words` | 存储敏感词库 |

> 也可以通过云函数自动创建：上传部署 `cloudfunctions/initDb` 云函数后，在小程序中调用该云函数即可自动创建所有集合。

### 2.3 配置数据库权限
进入每个集合的「权限设置」，配置如下：

```
predictions 集合：
- 权限：所有用户可读，创建者可读写

likes 集合：
- 权限：所有用户可读，创建者可读写

comments 集合：
- 权限：所有用户可读，创建者可读写

sensitive_words 集合：
- 权限：所有用户可读，仅创建者可写（管理员手动添加）
```

### 2.4 添加初始敏感词
在 `sensitive_words` 集合中添加敏感词记录：

```json
{
  "word": "敏感词1",
  "status": 1
}
```

---

## 三、小程序配置

### 3.1 替换AppID
编辑 `project.config.json`，将 `YOUR_APPID` 替换为你的小程序AppID

### 3.2 替换云环境ID
编辑 `app.js`，将 `CLOUD_ENV_ID` 替换为你的云环境ID

```javascript
// app.js 第27行
const CLOUD_ENV_ID = '你的云环境ID';  // 例如：foresee-abc123
```

### 3.3 添加TabBar图标
在 `images/` 目录下添加以下图标（建议尺寸：81x81px）：

| 文件名 | 用途 |
|--------|------|
| `home.png` | 首页图标（未选中） |
| `home-active.png` | 首页图标（选中） |
| `add.png` | 发布图标（未选中） |
| `add-active.png` | 发布图标（选中） |
| `user.png` | 我的图标（未选中） |
| `user-active.png` | 我的图标（选中） |

### 3.4 添加占位图片
在 `images/` 目录下添加以下占位图片：

| 文件名 | 用途 |
|--------|------|
| `default-avatar.png` | 默认头像 |
| `like.png` | 点赞图标 |
| `liked.png` | 已点赞图标 |
| `comment.png` | 评论图标 |
| `empty.png` | 空状态图片 |

---

## 四、登录云函数配置

### 4.1 创建云函数
由于使用OpenID需要云函数支持，需要创建login云函数：

1. 在项目根目录创建 `cloudfunctions/login/` 目录
2. 创建 `index.js` 文件：

```javascript
// cloudfunctions/login/index.js
exports.main = async (event, context) => {
  const wxContext = wx.getCloudContext();
  const res = await wxContext.getOpenid();
  return {
    openid: res.openid
  };
};
```

3. 创建 `package.json` 文件：

```json
{
  "name": "login",
  "version": "1.0.0",
  "main": "index.js"
}
```

4. 右键点击login文件夹 → 上传并部署

### 4.2 简化方案（可选）
如果暂时无法部署云函数，代码中已包含备用方案：
- 用户首次使用时，会显示临时登录状态
- 可以正常使用发布、点赞等功能
- OpenID会在后续自动获取

---

## 五、导入项目

### 5.1 打开项目
1. 打开微信开发者工具
2. 点击「导入项目」
3. 选择项目根目录
4. 填写AppID

### 5.2 编译预览
1. 点击「编译」按钮
2. 扫码在手机预览
3. 或点击「预览」生成小程序码

---

## 六、功能测试

### 6.1 测试清单
- [ ] 首页加载热门预测列表
- [ ] 下拉刷新功能
- [ ] 发布预测（需填写10-500字，选择截止时间）
- [ ] 点赞/取消点赞
- [ ] 预测详情页查看
- [ ] 发表评论
- [ ] 我的页面 - 我的发布
- [ ] 我的页面 - 我的点赞
- [ ] 敏感词过滤
- [ ] 异常提示（网络错误、内容违规等）

### 6.2 常见问题

| 问题 | 解决方案 |
|------|----------|
| 云数据库连接失败 | 检查云环境ID是否正确 |
| 登录失败 | 检查login云函数是否部署 |
| 图片不显示 | 检查images目录是否有对应图标 |
| 发布失败 | 检查敏感词过滤、输入验证 |
| 点赞无反应 | 检查openid是否正确获取 |

---

## 七、发布上线

### 7.1 上传代码
1. 点击微信开发者工具「上传」按钮
2. 填写版本号和备注
3. 提交审核

### 7.2 审核通过
1. 登录微信公众平台
2. 点击「发布」
3. 小程序即可在线使用

---

## 八、技术支持

- 微信小程序文档：https://developers.weixin.qq.com/miniprogram/dev/
- 微信云开发文档：https://developers.weixin.qq.com/miniprogram/dev/wxcloud/
- WeUI组件库：https://weui.io/

---

## 版本信息
- 版本：1.0.0
- 更新日期：2026-02-25
- 技术栈：微信原生小程序 + 微信云开发 + WeUI
