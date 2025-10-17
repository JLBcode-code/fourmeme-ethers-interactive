import 'dotenv/config';
import inquirer from 'inquirer';
import { ethers } from 'ethers';
import { RPC_URL, PRIVATE_KEY, DEFAULT_SLIPPAGE_BPS } from './config/config.js';
import { buyOnPancake, sellOnPancake } from './service/pancake.js';
import { buyOnFourmemeBondingCurve } from './service/fourmeme.js';
import { ERC20_ABI } from './config/abis.js';

function getProviderAndSigner() {
  if (!PRIVATE_KEY) throw new Error('PRIVATE_KEY missing in .env');
  const provider = new ethers.JsonRpcProvider(RPC_URL);
  const signer = new ethers.Wallet(PRIVATE_KEY, provider);
  return { provider, signer };
}

async function promptMain() {
  const { action } = await inquirer.prompt([{
    type: 'list',
    name: 'action',
    message: '选择操作 / Choose action',
    choices: [
      { name: '买入 Buy', value: 'buy' },
      { name: '卖出 Sell', value: 'sell' },
      { name: '查看钱包 Check wallet', value: 'check' },
      { name: '退出 Exit', value: 'exit' }
    ]
  }]);
  return action;
}

async function promptBuy() {
  const q = await inquirer.prompt([
    {
      type: 'list',
      name: 'mode',
      message: '买入路径 / Where to buy?',
      choices: [
        { name: 'PancakeSwap V2', value: 'pancake' },
        { name: 'Four.meme (bonding curve, placeholder)', value: 'fourmeme' }
      ]
    },
    { type: 'input', name: 'token', message: '代币合约地址 Token address (0x...)', validate: v => /^0x[0-9a-fA-F]{40}$/.test(v) || '请输入合法的地址' },
    { type: 'input', name: 'bnb', message: '花费的 BNB 数量 Amount of BNB (e.g., 0.02)', validate: v => +v > 0 || '必须 > 0' },
    { type: 'input', name: 'slippage', message: `滑点 bps（默认 ${DEFAULT_SLIPPAGE_BPS}）`, default: String(DEFAULT_SLIPPAGE_BPS), validate: v => +v >= 0 }
  ]);
  return q;
}

async function promptSell(provider, signer) {
  const q1 = await inquirer.prompt([
    { type: 'input', name: 'token', message: '代币合约地址 Token address (0x...)', validate: v => /^0x[0-9a-fA-F]{40}$/.test(v) || '地址不合法' },
    { type: 'input', name: 'amount', message: '卖出数量（按人类可读单位，例如 1.5）', validate: v => +v > 0 || '必须 > 0' },
  ]);
  // Fetch decimals to parse human amount
  const token = new ethers.Contract(q1.token, ERC20_ABI, provider);
  let decimals = 18;
  try {
    decimals = await token.decimals();
  } catch {}
  const { slippage } = await inquirer.prompt([
    { type: 'input', name: 'slippage', message: `滑点 bps（默认 ${DEFAULT_SLIPPAGE_BPS}）`, default: String(DEFAULT_SLIPPAGE_BPS), validate: v => +v >= 0 }
  ]);
  return { ...q1, decimals, slippage };
}

async function doCheck(provider, signer) {
  const me = await signer.getAddress();
  const bal = await provider.getBalance(me);
  console.log('\n钱包地址 / Address:', me);
  console.log('BNB 余额 / BNB balance:', ethers.formatEther(bal));
  console.log('');
}

(async () => {
  const { provider, signer } = getProviderAndSigner();
  console.log('Connected to', RPC_URL);
  await doCheck(provider, signer);

  while (true) {
    const act = await promptMain();
    if (act === 'exit') break;

    if (act === 'check') {
      await doCheck(provider, signer);
      continue;
    }

    if (act === 'buy') {
      const { mode, token, bnb, slippage } = await promptBuy();
      const bnbWei = ethers.parseEther(String(bnb));
      const slip = Number(slippage);

      if (mode === 'pancake') {
        console.log('Buying on Pancake...');
        const rcpt = await buyOnPancake({ signer, tokenAddress: token, bnbAmountWei: bnbWei, slippageBps: slip });
        console.log('Tx hash:', rcpt.hash);
      } else {
        console.log('Buying on Four.meme bonding curve (placeholder raw tx)...');
        const rcpt = await buyOnFourmemeBondingCurve({ signer, tokenAddress: token, bnbAmountWei: bnbWei });
        console.log('Tx hash:', rcpt.hash);
      }
      continue;
    }

    if (act === 'sell') {
      const { token, amount, decimals, slippage } = await promptSell(provider, signer);
      const amountWei = ethers.parseUnits(String(amount), decimals);
      console.log(`Selling ${amount} (decimals=${decimals}) on Pancake...`);
      const rcpt = await sellOnPancake({ signer, tokenAddress: token, tokenAmountWei: amountWei, slippageBps: Number(slippage) });
      console.log('Tx hash:', rcpt.hash);
      continue;
    }
  }

  console.log('Bye.');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
