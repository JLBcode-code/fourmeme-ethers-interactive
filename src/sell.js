import { FourTrading } from 'jlbcode-four-meme';
import { ethers } from 'ethers';

const trading = new FourTrading({
    rpcUrl: '',
    wssUrl: '',  // 事件订阅必需
    privateKey: ''
});

// 首先，授权代币使用
const tokenAmount = ethers.parseUnits('1647840.241755214', 18);
await trading.approveToken('0x265f8f0cfabfde74bb83413789ce90125f014444', tokenAmount);

// 然后卖出代币
const minBNB = ethers.parseEther('0.0000001');

const result = await trading.sellToken({
    tokenAddress: '0x265f8f0cfabfde74bb83413789ce90125f014444',
    amount: tokenAmount,  // 要卖出的代币数量（bigint）
    minFunds: minBNB      // 最少接收的 BNB（bigint）
});

console.log(`交易成功: ${result.txHash}`);