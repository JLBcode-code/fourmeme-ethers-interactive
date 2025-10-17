import TelegramBot from 'node-telegram-bot-api';
import { ethers } from 'ethers';
import {provider, ERC20_ABI, isAddress, isEvmAddress, fetchTokenName, getTokenBalanceInfo, mdEscape} from './config/tool.js';
import {buyTokenFlow, sellTokenFlow} from "./buy.js";
import { TELEGRAM_BOT_TOKEN,PRIVATE_KEY } from './config/config.js';
/**
 * 主程序：启动 bot、等你发合约地址就买
 */
/** ---- 主程序 ---- **/
async function main() {
    // 连接 Telegram Bot
    const bot = new TelegramBot(TELEGRAM_BOT_TOKEN, { polling: true });
    console.log('Bot 已启动。发送 0x 合约地址即可查询。');
    // 从私钥创建钱包实例，获取地址
    const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
    const walletAddress = await wallet.getAddress();
    bot.on('message', async (msg) => {
        const chatId = msg.chat.id;
        const text = (msg.text || '').trim();

        // 只接受 BSC 合约地址
        if (!isEvmAddress(text)) {
            await bot.sendMessage(
                chatId,
                '请发送 **BSC 合约地址**（0x 开头的 40 位十六进制）。\n例如：`0x...`',
                { parse_mode: 'Markdown' }
            );
            return;
        }
        const tokenAddress = ethers.getAddress(text); // checksum 格式
        try {
            
            // 查询 name / symbol / 持仓
            const tokenname = await fetchTokenName(tokenAddress);
            const balanceInfo = await getTokenBalanceInfo(tokenAddress,walletAddress);
            const holdingText = `
📥 *当前持仓:* ${balanceInfo.adjustedBalance} ${mdEscape(tokenname.symbol)}  
`.trim();

            const messageText = `
*${mdEscape(tokenname.symbol)} (${mdEscape(tokenname.name)})*

🪙 *合约地址CA*
\`${tokenAddress}\`
${holdingText}
`.trim();
            // Inline Keyboard（完全按你给的格式）
            const options = {
                parse_mode: 'Markdown',
                disable_web_page_preview: true,
                reply_markup: JSON.stringify({
                    inline_keyboard: [
                        [
                            { text: '⚡️ 买 0.01B',  callback_data: `buy_${tokenAddress}_0.01` },
                            { text: '⚡️ 买 0.03B',  callback_data: `buy_${tokenAddress}_0.03` },
                            { text: '⚡️ 买 0.05B',  callback_data: `buy_${tokenAddress}_0.05` },
                            { text: '⚡️ 买 0.07B',  callback_data: `buy_${tokenAddress}_0.07` },
                        ],
                        [
                            { text: '⚡️ 买 0.1B',    callback_data: `buy_${tokenAddress}_0.1` },
                            { text: '⚡️ 买 0.2B',  callback_data: `buy_${tokenAddress}_0.2` },
                            { text: '⚡️ 买 0.5B',  callback_data: `buy_${tokenAddress}_0.5` },
                            { text: '⚡️ 买 1B',    callback_data: `buy_${tokenAddress}_1` },
                        ],
                        [
                            { text: '📌 卖 10%',    callback_data: `sell_${tokenAddress}_10` },
                            { text: '📌 卖 30%',    callback_data: `sell_${tokenAddress}_30` },
                            { text: '📌 卖 50%',    callback_data: `sell_${tokenAddress}_50` },
                            { text: '📌 卖 100%',   callback_data: `sell_${tokenAddress}_100` },
                        ],
                    ],
                }),
            };

            await bot.sendMessage(chatId, messageText, options);
        } catch (e) {
            const reason = e?.reason || e?.shortMessage || e?.message || String(e);
            await bot.sendMessage(chatId, `查询失败：\`${mdEscape(reason)}\``, { parse_mode: 'Markdown' });
            console.error('query error:', e);
        }
    });

    // （可选）按钮回调入口——你后续可在这里接入四方买卖逻辑
    bot.on('callback_query', async (q) => {
        try {
            const chatId = q.message.chat.id;
            const data = q.data || '';
            await bot.answerCallbackQuery(q.id, { text: '已收到指令' });
            // 判断是否为买入操作
            if (data.startsWith('buy_')) {
                // 从 callback_data 中获取 token 地址和金额
                const [trade,tokenAddress, amount] = data.split('_'); // 使用 _ 来分割数据
                console.log(amount)
                const amountInRaw = Math.floor(parseFloat(amount)); // 将金额转换为整数（raw 处理）

                await bot.answerCallbackQuery(q.id, { text: `正在买入 ${amount} BNB...` });
                // 调用买入方法（假设 sellExecuteSwap 是买入的方法）
                const txid = await buyTokenFlow(tokenAddress, amount);

                await bot.sendMessage(chatId, `️⚡️该笔交易已成功上链：[点击查看交易](https://solscan.io/tx/${txid.txHash})`, { parse_mode: 'Markdown',disable_web_page_preview: true, });
            }else {
                // 从 callback_data 中获取 token 地址和金额
                const [trade,tokenAddress, amount] = data.split('_'); // 使用 _ 来分割数据
                await bot.answerCallbackQuery(q.id, { text: `正在买入 ${amount} BNB...` });
                // 调用买入方法（假设 sellExecuteSwap 是买入的方法）
                const txid = await sellTokenFlow(tokenAddress, amount);
            }
        } catch (e) {
            console.error('callback error:', e);
        }
    });
}

// 入口
main().catch((e) => {
    console.error(e);
    process.exit(1);
});
