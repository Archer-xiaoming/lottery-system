# GitHub Pages 部署指引

本文档将详细指导您如何将抽奖系统项目部署到 GitHub Pages。

## 📋 部署前准备

### 1. 确认项目状态
- ✅ 项目已上传到 GitHub 仓库：`https://github.com/Archer-xiaoming/lottery-system.git`
- ✅ GitHub Actions 工作流文件已创建：`.github/workflows/deploy.yml`
- ✅ Vite 配置已更新支持 GitHub Pages

### 2. 环境变量准备
确保您有以下 Supabase 环境变量：
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

## 🚀 部署步骤

### 步骤 1：配置 GitHub Secrets

1. 打开您的 GitHub 仓库：https://github.com/Archer-xiaoming/lottery-system
2. 点击 **Settings** 选项卡
3. 在左侧菜单中找到 **Secrets and variables** → **Actions**
4. 点击 **New repository secret** 按钮
5. 添加以下两个 secrets：

   **Secret 1:**
   - Name: `VITE_SUPABASE_URL`
   - Value: 您的 Supabase 项目 URL

   **Secret 2:**
   - Name: `VITE_SUPABASE_ANON_KEY`
   - Value: 您的 Supabase 匿名密钥

### 步骤 2：启用 GitHub Pages

1. 在同一个 **Settings** 页面中，向下滚动找到 **Pages** 选项
2. 在 **Source** 部分，选择 **GitHub Actions**
3. 保存设置

### 步骤 3：推送更新并触发部署

1. 确保所有更改已提交到 main 分支：
   ```bash
   git add .
   git commit -m "Add GitHub Pages deployment configuration"
   git push origin main
   ```

2. 推送后，GitHub Actions 将自动开始构建和部署流程

### 步骤 4：监控部署状态

1. 在 GitHub 仓库中，点击 **Actions** 选项卡
2. 您将看到 "Deploy to GitHub Pages" 工作流正在运行
3. 点击工作流查看详细的构建日志
4. 等待所有步骤完成（通常需要 2-5 分钟）

### 步骤 5：访问部署的网站

部署成功后，您的网站将可以通过以下 URL 访问：
```
https://archer-xiaoming.github.io/lottery-system/
```

## 🔧 故障排除

### 常见问题

**1. 构建失败**
- 检查 GitHub Secrets 是否正确设置
- 确认 Supabase 环境变量值没有多余的空格或引号

**2. 页面显示 404**
- 确认 GitHub Pages 设置中选择了 "GitHub Actions" 作为源
- 检查 `vite.config.ts` 中的 base 路径是否正确

**3. 功能异常**
- 检查浏览器控制台是否有错误信息
- 确认 Supabase 配置是否正确

### 调试步骤

1. **检查 Actions 日志**：
   - 进入 GitHub 仓库的 Actions 页面
   - 点击失败的工作流查看详细错误信息

2. **验证环境变量**：
   - 确保 Secrets 名称完全匹配（区分大小写）
   - 重新创建 Secrets 如果有疑问

3. **本地测试**：
   ```bash
   npm run build
   npm run preview
   ```

## 📝 重要说明

### 自动部署
- 每次推送到 main 分支都会触发自动部署
- 部署过程完全自动化，无需手动干预

### 域名访问
- 默认域名：`https://archer-xiaoming.github.io/lottery-system/`
- 可以配置自定义域名（需要额外设置）

### 安全性
- 环境变量通过 GitHub Secrets 安全存储
- 不会在代码中暴露敏感信息

## 🎉 完成

按照以上步骤，您的抽奖系统应该已经成功部署到 GitHub Pages！

如果遇到任何问题，请检查：
1. GitHub Actions 的构建日志
2. 浏览器开发者工具的控制台错误
3. Supabase 项目的配置和权限设置

---

**提示**：GitHub Pages 在中国大陆的访问可能不够稳定，如果需要更好的访问体验，建议考虑使用国内的云服务提供商。