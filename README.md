# 智为AI 官网

智为AI 是面向中小企业的 AI 数字员工产品官网。当前前端项目位于 `prototype/` 目录，使用 React、Vite 和 Three.js 构建。

## 本地启动

```bash
npm --prefix prototype install
npm --prefix prototype run dev
```

## 构建

```bash
npm run build
```

构建产物位于：

```text
prototype/dist
```

## EdgeOne Pages 部署建议

- 安装命令：`npm install`
- 构建命令：`npm run build`
- 输出目录：`prototype/dist`

如果平台支持项目根目录配置，也可以把根目录设置为 `prototype`，构建命令使用 `npm run build`，输出目录使用 `dist`。
