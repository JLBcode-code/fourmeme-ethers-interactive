export const PROXY_ADDRESS = '0x5c952063c7fc8610FFDB798152D69F0B9550762b';

export const PANCAKE_ROUTER = '0x10ED43C718714eb63d5aA57B78B54704E256024E'; // BSC Mainnet V2
export const WBNB_ADDRESS   = '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c'; // 修正为正确校验和
export const TOKEN_ABI = [
    'function approve(address spender, uint256 amount) returns (bool)',
    'function allowance(address owner, address spender) view returns (uint256)',
    'function balanceOf(address owner) view returns (uint256)',
    'function decimals() view returns (uint8)'
];
export const ROUTER_ABI = [
    'function getAmountsOut(uint amountIn, address[] calldata path) view returns (uint[] memory amounts)',
    'function swapExactTokensForETHSupportingFeeOnTransferTokens(uint amountIn, uint amountOutMin, address[] calldata path, address to, uint deadline)'
];