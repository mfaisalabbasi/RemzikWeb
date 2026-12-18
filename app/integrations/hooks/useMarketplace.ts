import { useState } from "react";
import { ethers } from "ethers";
import { useAccount } from "wagmi";
import { resolveRuntimeConfig } from "../../integrations/lib/runtime-config";

const FALLBACK_MARKETPLACE =
  process.env.NEXT_PUBLIC_LOCAL_MARKETPLACE_ADDRESS ||
  process.env.NEXT_PUBLIC_MARKETPLACE_ADDRESS ||
  "0xA51c1fc2f0D1a1b8494Ed1FE312d7C3a78Ed91C0";

const FALLBACK_STABLECOIN =
  process.env.NEXT_PUBLIC_LOCAL_STABLECOIN_ADDRESS ||
  process.env.NEXT_PUBLIC_STABLECOIN_ADDRESS ||
  "0x5FbDB2315678afecb367f032d93F642f64180aa3";

export function useMarketplace() {
  const [isProcessing, setIsProcessing] = useState(false);
  const { address } = useAccount();

  const initiateTrade = async (listingId: string, totalPrice: number) => {
    if (!address) throw new Error("Wallet not connected");
    if (!window.ethereum) throw new Error("No browser wallet detected");

    setIsProcessing(true);

    try {
      const cfg = await resolveRuntimeConfig();
      const marketplaceAddress =
        cfg.contracts.marketplace || FALLBACK_MARKETPLACE;
      const stablecoinAddress = cfg.contracts.stablecoin || FALLBACK_STABLECOIN;

      if (!marketplaceAddress || !stablecoinAddress) {
        throw new Error(
          "Marketplace or stablecoin contract address not configured",
        );
      }

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      const marketplaceAbi = [
        "function initiateTrade(string listingId, address stablecoin, uint256 totalPrice) external returns (bytes32)",
      ];
      const erc20Abi = [
        "function approve(address spender, uint256 amount) external returns (bool)",
        "function allowance(address owner, address spender) external view returns (uint256)",
      ];

      const marketplace = new ethers.Contract(
        marketplaceAddress,
        marketplaceAbi,
        signer,
      );
      const stablecoin = new ethers.Contract(
        stablecoinAddress,
        erc20Abi,
        signer,
      );

      const amount = ethers.parseUnits(totalPrice.toString(), 6);

      const currentAllowance = await stablecoin.allowance(
        address,
        marketplaceAddress,
      );

      if (currentAllowance < amount) {
        console.log("Requesting approval...");
        const txApprove = await stablecoin.approve(marketplaceAddress, amount);
        await txApprove.wait();
        console.log("Approval confirmed.");
      }

      console.log("Initiating trade...");
      const tx = await marketplace.initiateTrade(
        listingId,
        stablecoinAddress,
        amount,
      );
      await tx.wait();

      console.log("Trade successfully initiated on-chain.");
      return true;
    } catch (error) {
      console.error("Marketplace Execution Failed:", error);
      throw error;
    } finally {
      setIsProcessing(false);
    }
  };

  return { initiateTrade, isProcessing };
}
