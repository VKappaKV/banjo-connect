import BanjoConnect from "banjo-connect";

const output = document.getElementById("output")!;
const status = document.getElementById("status")!;
const connectBtn = document.getElementById("connectBtn") as HTMLButtonElement;
const signBtn = document.getElementById("signBtn") as HTMLButtonElement;

const banjo = new BanjoConnect({ siteName: "Example dApp", debug: true });

function log(...args: unknown[]) {
  output.textContent += args.map((a) => JSON.stringify(a, null, 2)).join(" ") + "\n\n";
}

status.textContent = banjo.isAvailable()
  ? "✅ Banjo extension detected"
  : "ℹ️ Banjo extension not found (web fallback)";

connectBtn.disabled = false;

connectBtn.addEventListener("click", async () => {
  try {
    connectBtn.disabled = true;
    log("Connecting to testnet-v1.0...");
    const addresses = await banjo.connect("testnet-v1.0");
    log("Connected addresses:", addresses);
    signBtn.disabled = false;
  } catch (error) {
    log("Connect error:", error);
  } finally {
    connectBtn.disabled = false;
  }
});

signBtn.addEventListener("click", async () => {
  try {
    signBtn.disabled = true;
    log("Requesting signature...");
    const result = await banjo.signTxns([
      { txn: "", message: "Example transaction" },
    ]);
    log("Signed transactions:", result);
  } catch (error) {
    log("Sign error:", error);
  } finally {
    signBtn.disabled = false;
  }
});
