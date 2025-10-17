import { FourTrading } from 'jlbcode-four-meme';
import { ethers } from 'ethers';
import {checkTokenGraduation, ERC20_ABI, provider, approveTokenFlow} from './config/tool.js';
import {PRIVATE_KEY, RPC_URL, WSS_URL, BUY_GAS_PRICE, SELL_GAS_PRICE} from "./config/config.js";
import { PROXY_ADDRESS} from "./config/constants.js";
import {buyOnPancakeSwap, sellOnPancakeSwap} from "./service/pancake.js";

const trading = new FourTrading({
    rpcUrl: RPC_URL,
    wssUrl: WSS_URL,
    privateKey: PRIVATE_KEY
});
/**
 * 封装一次买入流程：quote -> minAmount -> buy -> 返回结果
 */
export async function buyTokenFlow(tokenAddress,amount) {
    // 开始计时
    const startTime = Date.now();
    try {
        // 先检查是否毕业
        const gradInfo = await checkTokenGraduation(tokenAddress);
        if (gradInfo?.hasGraduated) {
            console.log('代币已毕业，使用 PancakeSwap 购买');
            const result = await buyOnPancakeSwap(tokenAddress, amount);
            
            // 计算耗时并返回
            const endTime = Date.now();
            const executionTime = endTime - startTime;
            console.log(`买入流程耗时: ${executionTime}ms (${(executionTime/1000).toFixed(2)}秒)`);
            
            return { ...result, executionTime };
        }

        // 定义金额（SDK 要求 bigint 类型）
        const bnbAmount = ethers.parseEther(amount);

        // 获取价格报价
        const quote = await trading.quoteBuy(tokenAddress, bnbAmount);
        
        // 分段计时：从开始到获得报价的耗时
        const quoteEndTime = Date.now();
        const quoteExecutionTime = quoteEndTime - startTime;

        // 计算滑点保护的最小值
        const minAmount = (quote.tokenAmount * 90n) / 100n; // 10% 滑点
        const buyGasPrice = ethers.parseUnits(BUY_GAS_PRICE, 'gwei'); // 从配置读取
        
        // 买入代币
        const result = await trading.buyToken({
            tokenAddress: tokenAddress,
            fundsInBNB: bnbAmount,
            minAmount: minAmount,
            gas: {
                gasLimit: 500000n,
                gasPrice: buyGasPrice,
            },
        });
        console.log(`交易成功: ${JSON.stringify(result.txHash)}`);
        
        // 计算耗时并返回
        const endTime = Date.now();
        const executionTime = endTime - startTime;
        console.log(`买入流程耗时: ${executionTime}ms (${(executionTime/1000).toFixed(2)}秒)`);
        
        // 授权检查
        console.log('Approving contract to spend tokens...');
        const approved = await approveTokenFlow(trading, tokenAddress);
        return {result};
    } catch (error) {
        // 即使出错也要计算耗时
        const endTime = Date.now();
        const executionTime = endTime - startTime;
        console.log(`买入流程失败，耗时: ${executionTime}ms (${(executionTime/1000).toFixed(2)}秒)`);
        throw error;
    }
}

export async function sellTokenFlow(tokenAddress, amount) {
    console.log(amount)
    // 开始计时
    const startTime = Date.now();
    console.log('--- Selling Tokens ---');
    try {
        // 先检查是否毕业
        const gradInfo = await checkTokenGraduation(tokenAddress);
        if (gradInfo?.hasGraduated) {
            console.log('代币已毕业，使用 PancakeSwap 卖出');
            const result = await sellOnPancakeSwap(tokenAddress, amount);
            // 计算耗时并返回
            const endTime = Date.now();
            const executionTime = endTime - startTime;

            return { ...result, executionTime };
        }
        
        // Step 1: Check token balance
        const tokenBalance = await trading.getTokenBalance(tokenAddress);
        
        if (parseFloat(tokenBalance) > 0) {
            const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
            const ownerAddress = await wallet.getAddress();
            
            // Step 2: 检查 allowance（用 ethers.js 查询）
            const abi = [
                "function allowance(address owner, address spender) view returns (uint256)"
            ];
            const token = new ethers.Contract(tokenAddress, abi, provider);
            const allowance = await token.allowance(ownerAddress, PROXY_ADDRESS);
            
            // 根据百分比计算卖出数量
            const percentage = parseFloat(amount); // amount 是百分比，如 10 表示 10%
            const totalBalance = parseFloat(tokenBalance);
            const sellAmountFloat = (totalBalance * percentage) / 100;
            const sellAmount = ethers.parseUnits(sellAmountFloat.toString(), 18);

            if (allowance === 0n) {
                console.log('Approving contract to spend tokens...');
                const approved = await approveTokenFlow(trading, tokenAddress, startTime);
                if (!approved) return; // 授权失败已在方法内打印耗时并返回
            }

            // Step 3: Sell tokens
            const sellGasPrice = ethers.parseUnits(SELL_GAS_PRICE, 'gwei'); // 从配置读取
            const sellParams = {
                tokenAddress: tokenAddress,
                amount: sellAmount,
                minFunds: 0n, // Minimum BNB to receive (slippage protection)
                gas: {
                    gasLimit: 500000n,
                    gasPrice: sellGasPrice,
                },
            };

            try {
                const sellResult = await trading.sellToken(sellParams);
                console.log(`✓ Sell successful: ${sellResult.txHash}\n`);
                // 计算耗时并打印
                const endTime = Date.now();
                const executionTime = endTime - startTime;
                
            } catch (error) {
                console.error('✗ Sell failed:', error.message, '\n');
                
                // 计算耗时并打印
                const endTime = Date.now();
                const executionTime = endTime - startTime;
                console.log(`卖出流程失败，耗时: ${executionTime}ms (${(executionTime/1000).toFixed(2)}秒)`);
            }
        } else {
            console.log('No tokens to sell\n');
            
            // 计算耗时并打印
            const endTime = Date.now();
            const executionTime = endTime - startTime;
            console.log(`卖出流程耗时: ${executionTime}ms (${(executionTime/1000).toFixed(2)}秒)`);
        }
    } catch (error) {
        console.error('卖出流程出错:', error.message);
        
        // 计算耗时并打印
        const endTime = Date.now();
        const executionTime = endTime - startTime;
        console.log(`卖出流程失败，耗时: ${executionTime}ms (${(executionTime/1000).toFixed(2)}秒)`);
    }
}


