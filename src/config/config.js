import { config } from 'dotenv';

const result = config();
export const CHAIN_ID = 56; // BNB Smart Chain mainnet

export const RPC_URL = process.env.RPC_URL;
export const WSS_URL  = process.env.WSS_URL;
export const PRIVATE_KEY = process.env.PRIVATE_KEY;
export const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
export const DEFAULT_SLIPPAGE_BPS = Number(process.env.DEFAULT_SLIPPAGE_BPS || 500); // 2%
export const DEFAULT_DEADLINE_MIN = Number(process.env.DEFAULT_DEADLINE_MIN || 5);
export const BUY_GAS_PRICE = process.env.BUY_GAS_PRICE || '5';  // 默认 5 gwei
export const SELL_GAS_PRICE = process.env.SELL_GAS_PRICE || '5'; // 默认 5 gwei
// PancakeSwap V2 (mainnet)
export const PANCAKE_ROUTER = '0x10ED43C718714eb63d5aA57B78B54704E256024E';
export const PANCAKE_FACTORY = '0xCA143Ce32Fe78f1f7019d7d551a6402fC5350c73';
export const WBNB = '0xBB4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c';

