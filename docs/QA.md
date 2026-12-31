# 可重复验证

使用 Node.js 26、与锁文件相符的依赖和 Playwright Chromium。运行 npm run verify，覆盖构建、服务端规则、多人消息和两个独立浏览器上下文。可用 QA_STORY=1 扩展完整故事、十二题短句与四个章后情境，QA_DUPLICATE=1 检查重复标签页。每次使用临时身份、合成媒体和回环端口。不要连接正在运行的玩家档。

## 可选的本地 Worker 验证

先 npm run build。在已有 Miniflare 5、workerd 与 Chromium 的环境执行 npm run test:worker。运行时需能通过 Node 模块查找解析 miniflare，可用进程级 NODE_PATH 指向已安装的工具依赖目录。测试使用临时 SQLite 数据、临时随机值和本机服务绑定，不需要登录或提供任何生产秘密。

普通 tsconfig 覆盖 TypeScript；Worker 和 Pages 的 JavaScript 需另用 TypeScript 的 allowJs、checkJs 和对应 Workers 类型检查。

## 语音回归

Node 和本地 Worker 共用 tests/voice-contract.mjs。使用虚构连接和合成 PCM，核对同时收听、真实接收名单、请求乱序、撤回、频道切换、同号接管及重连。还保留无编号旧客户端的对照。浏览器测试在本地服务暂缓一次真实批准，验证用户取消后不会采集，然后重新主动开麦。不要移除假音频设备参数。
