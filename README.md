# FastGPU Plugin for Cursor & Grok Bot

Compare live cloud GPU rental prices across 45+ clouds (H100, H200, B200, B300, A100, L40S, MI300X, RTX 5090, RTX 4090), size open-weight LLMs and video/image models, benchmark measured vLLM serving speeds, AND launch or stop real cloud GPUs across RunPod, Vast.ai, and Hyperstack directly from Cursor or Grok Bot via one-click OAuth 2.1 remote MCP.

<!-- workload-budget -->
## Budget a quarter of fine-tuning, serving and batch inference

[Compare live rentals](https://fastgpu-gpu-workload-budget.static.hf.space/#from=cursor) for one dense model. Include startup time, spot interruptions, disk and transfer charges. Reopen the link before renting to see how the total changed.

For a project skill, copy the complete [gpu-workload-budget folder](skills/gpu-workload-budget/) including its scripts into `.cursor/skills/` at the root of your project. Reopen the project in Cursor. The [workload budget skill](skills/gpu-workload-budget/) also compares month-to-month servers for the endpoint. Try this example.

> /gpu-workload-budget Budget an 8B dense model for Q1 2027. Run 13 QLoRA jobs of 50M tokens each, serve it 24 hours a day and process 90 offline batches of 50M input and 10M output tokens each. Compare spot with one interruption per job against on-demand. Keep the total under $500.

The optional local calculator uses Node.js with built-in fetch. It sends numeric sizing inputs and workload settings to the public FastGPU price APIs. Your spending limit and cost adjustments stay local unless you share the plan link. The hosted MCP connection alone supports individual job and inference quotes.
<!-- /workload-budget -->

## Install in Cursor or Grok Bot (OAuth 2.1 Remote MCP)

Add FastGPU's hosted OAuth 2.1 Streamable HTTP MCP server to `.cursor/mcp.json` (project or `~/.cursor/mcp.json` globally):

```json
{
  "mcpServers": {
    "fastgpu": {
      "url": "https://fastgpu.co/api/mcp/connect"
    }
  }
}
```

Cursor and Grok Bot automatically discover FastGPU's OAuth 2.1 metadata via `/.well-known/oauth-protected-resource/api/mcp/connect` and `/.well-known/oauth-authorization-server`, register via RFC 7591, and open a one-click sign-in and Allow screen at `https://fastgpu.co/oauth/authorize`.

- **Focused GPU Router server (launch & manage GPUs only):** `https://fastgpu.co/api/mcp/router`
- **Public read-only price comparison server (no sign-in required):** `https://fastgpu.co/api/mcp`

## Included Tools & Skills

### GPU Router, Wallet & History Tools (OAuth 2.1)
- **`check_wallet_balance`**: Check your prepaid FastGPU GPU router wallet balance, reserved funds, active instances, Data API plan, and one-click Stripe top-up links.
- **`launch_gpu`**: Route any described AI/ML workload to the cheapest in-stock connected cloud (RunPod, Vast.ai, Hyperstack) and provision a live Jupyter-ready GPU billed by the second. Returns a direct Stripe top-up link if wallet balance is below the launch reserve.
- **`list_gpu_instances`**: Refresh and list running/recent GPU instances with live Jupyter/SSH connection links, GPU utilization telemetry, and accrued runtime cost.
- **`stop_gpu_instance`**: Terminate a running GPU instance on the provider and settle actual elapsed runtime to your wallet.
- **`get_gpu_price_history`**: Query daily GPU price series and raw timestamped market observations (with direct upgrade checkout links if a deeper tier is needed).
- **`get_buyer_pack_checkout`**: Get direct one-time Stripe Checkout links (no subscription, instant PDF business invoice) for FastGPU's Q1 2027 Buyer Packs ($29 Team GPU Alerts, $49 GPU Price Files, $69 Bundle).

### Live Market Comparison, Sizing & Cluster Tools
- **`list_gpu_prices`**: Cheapest live on-demand rental rate per GPU model across marketplaces, neoclouds, and hyperscalers.
- **`match_workload`**: Sizes open-weight Hugging Face LLMs, image, and video models (ComfyUI/FLUX.1/FLUX.2, Wan 2.2, HunyuanVideo 1.5, LTX-2, Qwen3/Qwen4, DeepSeek-R1 70B, Llama 3.3 70B) with weights + KV cache + Engram CPU-RAM offload, filters out pre-Ampere GPUs that lack native BF16 on modern image/video jobs, and ranks the cheapest live cloud GPU setups inside optional hourly, total-job, and quote-age caps.
- **`estimate_finetune_cost`**: Estimates VRAM, runtime (using real measured fine-tuning speeds across 8 cloud GPUs), and total cloud cost for LoRA, QLoRA, and full fine-tuning runs across live clouds.
- **`plan_gpu_job`**: Plans exact total job cost, wall-clock runtime, target deadlines, and spot vs on-demand checkpoint tradeoffs.
- **`plan_monthly_inference`**: Plans 24/7 monthly cloud GPU inference and generation costs comparing flexible hourly clouds with flat-rate monthly GPU servers and break-even hours.
- **`estimate_creative_gpu_cost`**: Calculates real cost per video-minute, cost per 1,000 images, and cost per LoRA training run across 1x/2x/4x/8x parallel GPUs.
- **`list_llm_serving_speeds`**: Real hardware-timed vLLM serving speeds (1, 16, 64, and 256 concurrent users) with live $/1M answer tokens and median TTFT.
- **`get_model_gpu_matrix`**: Live Q1 2027 Model-to-GPU Cost & Throughput Matrix across 15 current open-weight LLMs and video/image models.
- **`price_gpu_cluster`**: Prices a multi-node GPU cluster held for weeks or months across posted commitment rates and FastGPU's brokerage desk capacity board.
- **`check_gpu_quote`**: Benchmarks a reserved or multi-month GPU cluster quote against live market rates.
- **`compare_short_gpu_jobs`**: Compares short-duration GPU jobs factoring in startup time and per-second vs per-minute vs per-hour billing increments.
- **`skills/gpu-procurement/SKILL.md`** & **`skills/gpu-workload-budget/SKILL.md`**: Teach Cursor to translate budgets into hard procurement limits and verify stock and quote freshness.

## Other Assistants

- **Claude Code:** `/plugin install fastgpu --marketplace founden-bot/fastgpu-claude-plugin`
- **Gemini CLI:** `gemini extensions install https://github.com/founden-bot/fastgpu-gemini`
- **Live web comparison & Q1 2027 tools:** [fastgpu.co/llm-tokens-per-second](https://fastgpu.co/llm-tokens-per-second) · [fastgpu.co/model-gpu-matrix](https://fastgpu.co/model-gpu-matrix) · [fastgpu.co/gpu-prices.md](https://fastgpu.co/gpu-prices.md) · [fastgpu.co/comfyui-video-lora-cost-calculator](https://fastgpu.co/comfyui-video-lora-cost-calculator) · [fastgpu.co/gpu-inference-cost-calculator](https://fastgpu.co/gpu-inference-cost-calculator) · [fastgpu.co/gpu-job-cost-calculator](https://fastgpu.co/gpu-job-cost-calculator) · [fastgpu.co/fine-tuning-cost-calculator](https://fastgpu.co/fine-tuning-cost-calculator) · [fastgpu.co/vram-calculator](https://fastgpu.co/vram-calculator) · [fastgpu.co/best-gpu-for](https://fastgpu.co/best-gpu-for) · [fastgpu.co/gpu-pricing](https://fastgpu.co/gpu-pricing) · [fastgpu.co/gpu-buyer-pack](https://fastgpu.co/gpu-buyer-pack) · [fastgpu.co/docs](https://fastgpu.co/docs)
- **Open Hugging Face Datasets & Spaces (CC BY 4.0):** [LLM Tokens/sec Space](https://huggingface.co/spaces/fastgpu/llm-tokens-per-second-by-gpu) · [fastgpu/llm-serving-gpu-benchmarks](https://huggingface.co/datasets/fastgpu/llm-serving-gpu-benchmarks) · [Live Model-to-GPU Matrix Space](https://huggingface.co/spaces/fastgpu/model-to-gpu-cost-matrix) · [fastgpu/comfyui-video-lora-gpu-benchmarks](https://huggingface.co/datasets/fastgpu/comfyui-video-lora-gpu-benchmarks) · [ComfyUI Video & LoRA Cost Space](https://huggingface.co/spaces/fastgpu/comfyui-video-lora-gpu-calculator) · [fastgpu/llm-finetune-gpu-benchmarks](https://huggingface.co/datasets/fastgpu/llm-finetune-gpu-benchmarks) · [fastgpu/cloud-gpu-prices](https://huggingface.co/datasets/fastgpu/cloud-gpu-prices) · [Hyperscaler vs GPU Cloud Savings Space](https://huggingface.co/spaces/fastgpu/hyperscaler-vs-gpu-cloud-calculator)

*Some of the links are from our partners. We might earn a commission if you click one.*

## License

MIT

## Q1 2027 GPU Rental vs. LLM API Break-Even & Bare-Metal Servers

- **[24/7 GPU Inference vs. LLM API Calculator](https://fastgpu.co/gpu-inference-cost-calculator?utm_source=github&utm_medium=readme&utm_campaign=fastgpu-cursor-plugin)**: compare monthly self-hosted GPU bills against per-token LLM API spend for Qwen4-35B-A3B, DeepSeek-V4.1-Flash, GLM-5.4, and Llama 3.3 70B.
- **[Dedicated Bare-Metal GPU Servers](https://fastgpu.co/bare-metal-gpu?utm_source=github&utm_medium=readme&utm_campaign=fastgpu-cursor-plugin)** and **[8-GPU Server Rental](https://fastgpu.co/8-gpu-server-rental?utm_source=github&utm_medium=readme&utm_campaign=fastgpu-cursor-plugin)**: live monthly bare-metal H100, H200, B200, L40S, and RTX 5090 rates alongside [Vultr $300 starter credit](https://fastgpu.co/free-gpu-credits/vultr) and [Database Mart 10% off (FASTGPU10)](https://fastgpu.co/free-gpu-credits/databasemart).
- **[Interactive Hugging Face Space](https://huggingface.co/spaces/fastgpu/llm-inference-cost-calculator)**: browser-based Q1 2027 break-even estimator.

<!-- short-job-bill -->
### Short & repeated GPU job billing (`compare_short_gpu_jobs`)

Compare actual bills across repeated short GPU runs (CI tests, Whisper batches, ComfyUI bursts, OCR) with verified per-start minimum charges and hourly-vs-bill ranking reversals via `compare_short_gpu_jobs` or [fastgpu.co/gpu-cost-calculator](https://fastgpu.co/gpu-cost-calculator?utm_source=cursor&utm_medium=plugin&utm_campaign=short-gpu-jobs).
<!-- /short-job-bill -->

<!-- vram-benchmark-2027 -->
### 2027 Live Cloud GPU `$/GB-VRAM/hr` & H100 / A100 / RTX 4090 Comparison

Compare live cost per GB of VRAM (`$/GB-VRAM/hr`) and memory bandwidth per dollar (`GB/s per $/hr`) across 69 GPU clouds ([live matrix](https://fastgpu.co/gpu-pricing?utm_source=cursor&utm_medium=plugin&utm_campaign=vram-price-2027) | [Open in Colab](https://colab.research.google.com/github/founden-bot/fastgpu-cloud-gpu-prices/blob/main/notebooks/2027_vram_price_and_h100_a100_4090_picker.ipynb) | [Zenodo DOI 10.5281/zenodo.25888266](https://zenodo.org/records/25888266)):

- **RTX 4090 (24 GB):** [$0.17/hr Packet.ai](https://fastgpu.co/providers/packet/rtx-4090?utm_source=cursor&utm_medium=plugin&utm_campaign=vram-price-2027) ($0.0071/GB-hr) | [$0.31/hr Vast.ai](https://fastgpu.co/providers/vast/rtx-4090?utm_source=cursor&utm_medium=plugin&utm_campaign=vram-price-2027) | [$0.34/hr RunPod](https://fastgpu.co/providers/runpod/rtx-4090?utm_source=cursor&utm_medium=plugin&utm_campaign=vram-price-2027)
- **RTX PRO 6000 (96 GB):** [$0.76/hr Packet.ai](https://fastgpu.co/providers/packet/rtx-pro-6000?utm_source=cursor&utm_medium=plugin&utm_campaign=vram-price-2027) ($0.0079/GB-hr)
- **A100 80GB:** [$0.79/hr Packet.ai](https://fastgpu.co/providers/packet/a100-80gb?utm_source=cursor&utm_medium=plugin&utm_campaign=vram-price-2027) | [$0.87/hr Vast.ai](https://fastgpu.co/providers/vast/a100-80gb?utm_source=cursor&utm_medium=plugin&utm_campaign=vram-price-2027) | [Vultr $300 free credit (125 hrs)](https://fastgpu.co/providers/vultr/a100-80gb?utm_source=cursor&utm_medium=plugin&utm_campaign=vram-price-2027)
- **H100 PCIe & H100 SXM (80 GB):** [H100 PCIe $1.99/hr on RunPod (+ $10 Google bonus)](https://fastgpu.co/providers/runpod/h100-pcie?utm_source=cursor&utm_medium=plugin&utm_campaign=vram-price-2027) | [H100 SXM $1.74/hr on Vast.ai](https://fastgpu.co/providers/vast/h100-sxm?utm_source=cursor&utm_medium=plugin&utm_campaign=vram-price-2027)

Some of the links are from our partners. We might earn a commission if you click one.
<!-- /vram-benchmark-2027 -->
