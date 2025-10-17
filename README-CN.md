# fourmeme-ethers-interactive

中文 | [English](./README.md)

一个功能强大的 **Four.meme & PancakeSwap** 交易机器人，支持通过 Telegram 快速交易 BSC 链上代币。

## ✨ 功能特性

- 🤖 **Telegram Bot 集成**：通过 Telegram 发送合约地址即可快速交易
- ⚡️ **极速上链**：优化的交易流程，实现毫秒级交易确认
- 🔄 **智能路由**：
  - 自动检测代币是否毕业
  - 未毕业代币：使用 Four.meme 内盘交易
  - 已毕业代币：自动切换到 PancakeSwap 外盘交易
- 💰 **灵活交易**：
  - 支持多档位快速买入（0.01B ~ 1B）
  - 支持按百分比卖出（10% ~ 100%）
- 🔐 **安全可靠**：
  - 自动处理代币授权（仅需一次）
  - 可配置滑点保护
  - 详细的交易日志和耗时统计

## 📦 安装

```bash
# 克隆项目
git clone <your-repo-url>
cd fourmeme-ethers-interactive

# 安装依赖
npm install
```

## ⚙️ 配置

### 1. 创建 `.env` 配置文件

```bash
cp .env.example .env
```

### 2. 编辑 `.env` 文件，填入以下参数：

```bash
# BSC RPC 节点地址
RPC_URL=https://bsc.blockrazor.xyz/1977804445815148544

# BSC WebSocket 节点地址（用于事件监听）
WSS_URL=wss://multi-flashy-research.bsc.quiknode.pro/your-key

# 钱包私钥（请妥善保管，不要泄露）
PRIVATE_KEY=0x你的私钥

# Telegram Bot Token（从 @BotFather 获取）
TELEGRAM_BOT_TOKEN=你的bot_token

# Gas Price 配置（单位：gwei）
BUY_GAS_PRICE=5       # 买入时的 Gas Price
SELL_GAS_PRICE=5      # 卖出时的 Gas Price
```

### 3. 参数说明

| 参数 | 说明 | 示例 |
|------|------|------|
| `RPC_URL` | BSC 主网 RPC 节点 | `https://bsc-dataseed1.binance.org` |
| `WSS_URL` | BSC WebSocket 节点 | `wss://bsc-ws-node.example.com` |
| `PRIVATE_KEY` | 钱包私钥（0x 开头） | `0x123abc...` |
| `TELEGRAM_BOT_TOKEN` | Telegram Bot Token | `123456:ABC-DEF...` |
| `BUY_GAS_PRICE` | 买入 Gas 价格（gwei） | `5` |
| `SELL_GAS_PRICE` | 卖出 Gas 价格（gwei） | `5` |

## 🚀 启动

```bash
npm start
```

启动成功后，你会看到：

```
Bot 已启动。发送 0x 合约地址即可查询。
当前钱包地址: 0x...
```

## 📱 使用方法

### 1. 打开 Telegram，找到你的机器人

### 2. 发送代币合约地址

发送 BSC 代币合约地址（例如：`0x123abc...`），机器人会返回：

```
📊 代币信息
🪙 合约地址：0x123abc...
📥 当前持仓：100 TOKEN

[⚡️ 买 0.01B] [⚡️ 买 0.03B] [⚡️ 买 0.05B] [⚡️ 买 0.07B]
[⚡️ 买 0.1B]  [⚡️ 买 0.2B]  [⚡️ 买 0.5B]  [⚡️ 买 1B]
[📌 卖 10%]   [📌 卖 30%]   [📌 卖 50%]   [📌 卖 100%]
```

### 3. 点击按钮交易

- **买入**：点击 `⚡️ 买 0.1B` 即可用 0.1 BNB 买入该代币
- **卖出**：点击 `📌 卖 50%` 即可卖出持仓的 50%

### 4. 查看交易结果

交易成功后，机器人会返回交易哈希和 BSCScan 链接：

```
⚡️ 该笔交易已成功上链：[点击查看交易](https://bscscan.com/tx/0x...)
买入流程耗时: 1234ms (1.23秒)
```

## 🔧 高级功能

### 自动授权管理

- 首次卖出代币时会自动授权
- 后续卖出无需重复授权，节省 Gas

### 智能路由切换

- 机器人会自动检测代币是否从 Four.meme 毕业
- 未毕业：使用 Four.meme 内盘交易（低滑点）
- 已毕业：自动切换到 PancakeSwap（流动性更好）

### 滑点保护

- Four.meme 内盘：默认 10% 滑点保护
- PancakeSwap 外盘：默认 5% 滑点保护
- 可在 `src/config/constants.js` 中自定义 `SLIPPAGE_BPS`

### 性能监控

每笔交易都会显示详细的耗时统计：

```
获得报价耗时: 234ms (0.23秒)
买入流程耗时: 1234ms (1.23秒)
```

## 📂 项目结构

```
fourmeme-ethers-interactive/
├── src/
│   ├── config/
│   │   ├── config.js         # 主配置文件
│   │   ├── constants.js      # 常量定义
│   │   └── tool.js           # 工具函数
│   ├── service/
│   │   └── pancake.js        # PancakeSwap 交易逻辑
│   ├── bot.js                # Telegram Bot 入口
│   └── buy.js                # 买入/卖出核心逻辑
├── .env                      # 环境变量配置
├── package.json
└── README.md
```

## ⚠️ 安全提示

1. **私钥安全**：
   - 不要将 `.env` 文件提交到 Git
   - 不要在公共场合分享私钥
   - 建议使用专用钱包进行交易

2. **Gas 费用**：
   - BSC 交易需要 BNB 作为 Gas 费
   - 建议保留至少 0.01 BNB 作为 Gas 储备

3. **交易风险**：
   - 加密货币交易存在风险
   - 请合理控制仓位
   - 做好风险管理

## 🐛 常见问题

### Q: 提示 "Insufficient funds" 怎么办？
A: 确保钱包有足够的 BNB 用于购买和支付 Gas 费。

### Q: 交易失败怎么办？
A: 检查：
- 网络连接是否正常
- Gas Price 是否设置合理
- 代币是否存在流动性

### Q: 如何修改买入金额档位？
A: 编辑 `src/bot.js` 中的 `inline_keyboard` 按钮配置。

## 📄 许可证

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

---

**免责声明**：本项目仅供学习交流使用，使用本工具进行交易的风险由使用者自行承担。