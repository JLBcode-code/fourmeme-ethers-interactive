import { ethers } from 'ethers';
import {DEFAULT_SLIPPAGE_BPS, PANCAKE_ROUTER, PRIVATE_KEY, WBNB} from '../config/config.js';

import {approvePancakeTokenFlow, provider} from "../config/tool.js";
import {ROUTER_ABI, TOKEN_ABI, WBNB_ADDRESS} from "../config/constants.js";

export async function buyOnPancakeSwap(tokenAddress, amount) {
  const signer = new ethers.Wallet(PRIVATE_KEY, provider);
  const ROUTER_ABI = [
    'function getAmountsOut(uint amountIn, address[] calldata path) view returns (uint[] memory amounts)',
    'function swapExactETHForTokensSupportingFeeOnTransferTokens(uint amountOutMin, address[] calldata path, address to, uint deadline) payable'
  ];
  const router = new ethers.Contract(PANCAKE_ROUTER, ROUTER_ABI, signer);

  const amountIn = ethers.parseEther(amount);

  // 规范化地址，避免因大小写不正确导致校验失败
  const wbnb = ethers.getAddress(WBNB_ADDRESS);
  const dest = ethers.getAddress(tokenAddress);
  const path = [wbnb, dest];

  const amounts = await router.getAmountsOut(amountIn, path);
  const expectedOut = amounts[1];
  const minOut = expectedOut * BigInt(10_000 - DEFAULT_SLIPPAGE_BPS) / 10_000n;

  const to = await signer.getAddress();
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 60 * 10);

  const tx = await router.swapExactETHForTokensSupportingFeeOnTransferTokens(
      minOut,
      path,
      to,
      deadline,
      { value: amountIn }
  );
  const receipt = await tx.wait();
  await approvePancakeTokenFlow(tokenAddress)
  console.log(`PancakeSwap 买入成功: ${tx.hash}`);
  return { txHash: tx.hash, receipt, expectedOut, minOut };
}
export async function sellOnPancakeSwap(tokenAddress, amount) {
  try {
    const signer = new ethers.Wallet(PRIVATE_KEY, provider);
    const router = new ethers.Contract(PANCAKE_ROUTER, ROUTER_ABI, signer);
    const token = new ethers.Contract(tokenAddress, TOKEN_ABI, signer);
    // 获取代币 decimals 和余额
    const decimals = await token.decimals();
    const balance = await token.balanceOf(await signer.getAddress());
    const balanceFloat = parseFloat(ethers.formatUnits(balance, decimals));

    // 计算卖出数量（与 sellTokenFlow 保持一致）
    let sellAmount;
    const percentage = parseFloat(amount); // amount 是百分比，如 10 表示 10%

    if (percentage === 100) {
      sellAmount = balance; // 卖出全部
    } else {
      // 按百分比卖出，与 sellTokenFlow 逻辑一致
      const sellAmountFloat = (balanceFloat * percentage) / 100;
      sellAmount = ethers.parseUnits(sellAmountFloat.toString(), decimals);
    }

    if (sellAmount === 0n) {
      throw new Error('没有足够的代币余额');
    }

    console.log(`按照 ${percentage}% 比例卖出: ${ethers.formatUnits(sellAmount, decimals)} 代币`);

    // 检查并授权
    const allowance = await token.allowance(await signer.getAddress(), PANCAKE_ROUTER);
    if (allowance < sellAmount) {
      console.log('授权代币给 PancakeSwap 路由...');
      const approveTx = await token.approve(PANCAKE_ROUTER, ethers.MaxUint256);
      await approveTx.wait();
      console.log('授权成功');
    }

    // 设置交易路径：Token -> WBNB
    const wbnb = ethers.getAddress(WBNB_ADDRESS);
    const dest = ethers.getAddress(tokenAddress);
    const path = [dest, wbnb];

    // 获取预期输出
    const amounts = await router.getAmountsOut(sellAmount, path);
    const expectedOut = amounts[1]; // 预期获得的 BNB
    const minOut = expectedOut * BigInt(10_000 - DEFAULT_SLIPPAGE_BPS) / 10_000n;

    const to = await signer.getAddress();
    const deadline = BigInt(Math.floor(Date.now() / 1000) + 60 * 20); // 20 分钟

    console.log(`预计获得: ${ethers.formatEther(expectedOut)} BNB`);
    console.log(`最小获得: ${ethers.formatEther(minOut)} BNB`);

    // 执行卖出交易
    const tx = await router.swapExactTokensForETHSupportingFeeOnTransferTokens(
        sellAmount,
        minOut,
        path,
        to,
        deadline,
        { gasLimit: 300000n }
    );

    const receipt = await tx.wait();
    console.log(`PancakeSwap 卖出成功: ${tx.hash}`);
    return {
      txHash: tx.hash,
      receipt,
      soldAmount: sellAmount,
      expectedBNB: expectedOut,
      minBNB: minOut
    };

  } catch (error) {
    console.error('PancakeSwap 卖出失败:', error.message);
    throw new Error(`PancakeSwap 卖出失败: ${error.message}`);
  }
}