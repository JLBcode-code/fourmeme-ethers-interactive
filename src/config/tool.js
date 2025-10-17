import { ethers } from 'ethers';
import {PANCAKE_ROUTER, PRIVATE_KEY, RPC_URL} from './config.js';
import {PROXY_ADDRESS, ROUTER_ABI, TOKEN_ABI} from "./constants.js";

export const provider = new ethers.JsonRpcProvider(RPC_URL);

export const ERC20_ABI = [
    'function name() view returns (string)',
    'function symbol() view returns (string)',
    'function decimals() view returns (uint8)',
    'function balanceOf(address) view returns (uint256)',
];

// 地址校验
export function isAddress(v) {
    return /^0x[0-9a-fA-F]{40}$/.test(v);
}

export function isEvmAddress(v) {
    return /^0x[0-9a-fA-F]{40}$/.test((v || '').trim());
}

export async function fetchTokenName(tokenAddress) {
    const c = new ethers.Contract(tokenAddress, ERC20_ABI, provider);
    const [name, symbol] = await Promise.all([c.name(), c.symbol()]);
    return { name, symbol };
}

export async function getTokenBalanceInfo(tokenAddress, holder) {
    if (!/^0x[0-9a-fA-F]{40}$/.test(holder)) {
        throw new Error('HOLDER_ADDRESS 不是合法的 EVM 地址');
    }
    const c = new ethers.Contract(tokenAddress, ERC20_ABI, provider);
    const [decimals, raw] = await Promise.all([c.decimals(), c.balanceOf(holder)]);
    const adjustedBalance = Number(ethers.formatUnits(raw, decimals));
    return { rawBalance: raw, adjustedBalance, decimals };
}

export function mdEscape(s = '') {
    // Telegram Markdown 转义（避免符号导致格式错误）
    return s.replace(/[_*[\]()~`>#+\-=|{}.!]/g, (m) => '\\' + m);
}
export async function checkTokenGraduation(tokenAddress) {
    const RESERVED_TOKENS = 200000000n; // 保留代币（BigInt）
    const INITIAL_RESERVES = 800000000n; // 初始真实储备
    // ERC-20 ABI（只需 balanceOf 方法）
    const tokenAbi = ['function balanceOf(address) view returns (uint256)'];
    const tokenContract = new ethers.Contract(tokenAddress, tokenAbi, provider);
    try {
        // 查询 decimals
        const decimals = 18;
        const decimalsBigInt = BigInt(decimals);
        const divisor = 10n ** decimalsBigInt;

        // 查询代理地址的代币余额（raw）
        const rawBalance = await tokenContract.balanceOf(PROXY_ADDRESS);
        // console.log(`Raw 余额: ${rawBalance.toString()}`);

        // 转换为实际代币数量
        const balance = Number(rawBalance) / Number(divisor); // 对于显示用，转为 Number（假设不超过 JS 安全整数）
        // 或用 BigInt 精确：const balanceBigInt = rawBalance / divisor;
        // console.log(`实际余额: ${balance.toFixed(2)}`);

        // 保留量和初始储备的 raw 等价（用于精确 BigInt 计算）
        const rawReserved = RESERVED_TOKENS * divisor;
        const rawInitialReserves = INITIAL_RESERVES * divisor;

        // 计算 leftTokens（raw 级别，确保精确）
        const rawLeftTokens = rawBalance - rawReserved;
        let progress = 100n;
        if (rawLeftTokens > 0n) {
            progress = 100n - ((rawLeftTokens * 100n) / rawInitialReserves);
        }

        const hasGraduated = rawBalance <= rawReserved;
        const progressPercent = Number(progress) / 10000; // BigInt 转换为百分比

        // console.log(`进度: ${progressPercent.toFixed(2)}%`);
        console.log(`是否毕业: ${hasGraduated ? '是' : '否'}`);

        return {
            rawBalance: rawBalance.toString(),
            balance: balance.toFixed(2),
            decimals,
            progress: progressPercent.toFixed(2),
            hasGraduated
        };
    } catch (error) {
        console.error('查询失败:', error);
        return null;
    }
}

/**
 * 封装授权逻辑：
 * trading: 
 * tokenAddress: 代币地址
 * approvalGasPrice: bigint 
 * startTime: 开始计时（用于失败时打印耗时）
 * 返回 true=成功  false=失败
 */
export async function approveTokenFlow(trading, tokenAddress) {
    try {
        const approvalGasPrice = ethers.parseUnits('5', 'gwei');
        await trading.approveToken(
            tokenAddress,
            undefined, // Max approval
            {
                gasLimit: 100000n,
                gasPrice: approvalGasPrice,
            }
        );
        console.log('✓ Approval successful\n');
        return true;
    } catch (error) {
        console.error('✗ Approval failed:', error.message, '\n');
        return false;
    }
}
export async function approvePancakeTokenFlow(tokenAddress) {
    try {
        const signer = new ethers.Wallet(PRIVATE_KEY, provider);
        const router = new ethers.Contract(PANCAKE_ROUTER, ROUTER_ABI, signer);
        const token = new ethers.Contract(tokenAddress, TOKEN_ABI, signer);
        console.log('授权代币给 PancakeSwap 路由...');
        const approveTx = await token.approve(PANCAKE_ROUTER, ethers.MaxUint256);
        await approveTx.wait();
        console.log('授权成功');
    } catch (error) {
        console.error('✗ Approval failed:', error.message, '\n');
        return false;
    }
}