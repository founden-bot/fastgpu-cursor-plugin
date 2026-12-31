# FastGPU Plugin for Cursor

Live cloud GPU rental prices across 45+ clouds (H100, H200, B200, B300, A100, L40S, MI300X, RTX 5090, RTX 4090), open-model VRAM sizing, and LoRA/QLoRA fine-tuning cost estimation inside Cursor. Zero authentication, no API key required.
<!-- workload-budget -->
## Budget a quarter of fine-tuning, serving and batch inference

[Compare live rentals](https://fastgpu-gpu-workload-budget.static.hf.space/#from=cursor) for one dense model. Include startup time, spot interruptions, disk and transfer charges. Reopen the link before renting to see how the total changed.

For a project skill, copy the complete [gpu-workload-budget folder](skills/gpu-workload-budget/) including its scripts into `.cursor/skills/` at the root of your project. Reopen the project in Cursor. The [workload budget skill](skills/gpu-workload-budget/) also compares month-to-month servers for the endpoint. Try this example.

> /gpu-workload-budget Budget an 8B dense model for Q1 2027. Run 13 QLoRA jobs of 50M tokens each, serve it 24 hours a day and process 90 offline batches of 50M input and 10M output tokens each. Compare spot with one interruption per job against on-demand. Keep the total under $500.

The optional local calculator uses Node.js with built-in fetch. It sends numeric sizing inputs and workload settings to the public FastGPU price APIs. Your spending limit and cost adjustments stay local unless you share the plan link. The hosted MCP connection alone supports individual job and inference quotes.
<!-- /workload-budget -->


## Install in Cursor

Add FastGPU's hosted Streamable HTTP MCP server to `.cursor/mcp.json` (project or `~/.cursor/mcp.json` globally):

```json
{
  "mcpServers": {
    "fastgpu": {
      "url": "https://fastgpu.co/api/mcp"
    }
  }
}
```

## Included Tools & Skill

- **`list_gpu_prices`**: Cheapest live on-demand rental rate per GPU model across marketplaces, neoclouds, and hyperscalers.
- **`match_workload`**: Sizes open-weight Hugging Face LLMs, image, and video models (ComfyUI/FLUX.1/FLUX.2, Wan 2.2, HunyuanVideo 1.5, LTX-2, Qwen3/Qwen4, DeepSeek-R1 70B, Llama 3.3 70B) with weights + KV cache + Engram CPU-RAM offload, filters out pre-Ampere GPUs that lack native BF16 on modern image/video jobs, and ranks the cheapest live cloud GPU setups inside optional hourly (`budget_usd_hr`), total-job (`max_total_usd` + `duration_hours`), and quote-age (`max_quote_age_minutes`) caps.
- **`estimate_finetune_cost`**: Estimates VRAM, runtime (using real measured fine-tuning speeds across 8 cloud GPUs: B200, H200, H100 SXM, A100 80GB, RTX 5090, RTX 4090, RTX PRO 4500, A40), and total cloud cost for LoRA, QLoRA, and full fine-tuning runs across live clouds.
- **`plan_gpu_job`**: Plans exact total job cost, wall-clock runtime, target deadlines, and spot vs on-demand checkpoint tradeoffs for LoRA/QLoRA, GRPO reasoning, Flux/video LoRA, and batch inference workloads (`GET /api/v1/job-cost`).
- **`plan_monthly_inference`**: Plans 24/7 monthly cloud GPU inference and generation costs (vLLM/SGLang open-weight LLMs with KV-cache sizing, ComfyUI video/image farms backed by measured Wan 2.2, LTX 2.5, and Z-Image Turbo timings, Whisper audio transcription, and embeddings), comparing flexible hourly clouds side by side with flat-rate monthly GPU servers and break-even hours (`GET /api/v1/inference-cost`).
- **`estimate_creative_gpu_cost`**: Calculates real cost per video-minute (Wan 2.2, LTX 2.5, HunyuanVideo 1.5/13B), cost per 1,000 images (Z-Image Turbo, FLUX.1-dev), and cost per LoRA training run (Z-Image Turbo, FLUX.2 klein 4B, Wan 2.2 14B, HunyuanVideo 1.5) across 1x/2x/4x/8x parallel GPUs, on-demand vs spot tradeoffs, and 1-click RunPod ComfyUI/AI-Toolkit templates (`GET /api/v1/creative-cost`).
- **`list_llm_serving_speeds`**: Real hardware-timed vLLM serving speeds (1, 16, 64, and 256 concurrent users) across rented cloud GPUs (H100 SXM, RTX PRO 6000, A100 80GB, RTX 5090, RTX 4090) with live on-demand hourly rates, $/1M answer tokens, median TTFT, power draw, and direct rental links (`GET /api/v1/serving-speeds`, JSON/CSV/Markdown).
- **`get_model_gpu_matrix`**: Returns the live Q1 2027 Model-to-GPU Cost & Throughput Matrix across 15 current open-weight LLMs (Qwen3/Qwen4, Gemma 4 31B, Muse Glimmer 30B, Mistral 5 Nano 95B, Llama 3.3 70B, gpt-oss-120b, DeepSeek V3.2 & V4.1 Flash) and video/image models (Wan 2.2, LTX 2.5, HunyuanVideo 1.5, Z-Image Turbo, FLUX.2 / FLUX.1-dev) on B200, H200, H100 SXM, RTX 5090, and RTX 4090 (`GET /api/v1/matrix`, or Markdown via `/gpu-prices.md` and `/model-gpu-matrix.md`).
- **`price_gpu_cluster`**: Prices a cluster held for weeks or months (for example 64 B200 for 3 months) at every posted cluster and commitment rate that applies to that exact size and term, shows matching capacity listed on FastGPU's brokerage desk (holders not named), and returns the desk's request form pre-filled with the order. It never files a request itself.
- **`check_gpu_quote`**: Benchmarks a reserved or multi-month GPU cluster quote against live market rates (`GET /api/v1/quote-check`).
- **`skills/gpu-procurement/SKILL.md`**: Teaches Cursor to translate natural budgets into hard procurement limits, verify stock and quote freshness, and hand off to live provider pages only when you pick a setup.

## Other Assistants

- **Claude Code:** `/plugin install fastgpu --marketplace founden-bot/fastgpu-claude-plugin`
- **Gemini CLI:** `gemini extensions install https://github.com/founden-bot/fastgpu-gemini`
- **Live web comparison & Q1 2027 tools:** [fastgpu.co/llm-tokens-per-second](https://fastgpu.co/llm-tokens-per-second) · [fastgpu.co/model-gpu-matrix](https://fastgpu.co/model-gpu-matrix) · [fastgpu.co/gpu-prices.md](https://fastgpu.co/gpu-prices.md) · [fastgpu.co/comfyui-video-lora-cost-calculator](https://fastgpu.co/comfyui-video-lora-cost-calculator) · [fastgpu.co/gpu-inference-cost-calculator](https://fastgpu.co/gpu-inference-cost-calculator) · [fastgpu.co/gpu-job-cost-calculator](https://fastgpu.co/gpu-job-cost-calculator) · [fastgpu.co/fine-tuning-cost-calculator](https://fastgpu.co/fine-tuning-cost-calculator) · [fastgpu.co/vram-calculator](https://fastgpu.co/vram-calculator) · [fastgpu.co/best-gpu-for](https://fastgpu.co/best-gpu-for) · [fastgpu.co/gpu-pricing](https://fastgpu.co/gpu-pricing) · [fastgpu.co/docs](https://fastgpu.co/docs)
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
