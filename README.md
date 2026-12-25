# FastGPU Plugin for Cursor

Live cloud GPU rental prices across 45+ clouds (H100, H200, B200, B300, A100, L40S, MI300X, RTX 5090, RTX 4090), open-model VRAM sizing, and LoRA/QLoRA fine-tuning cost estimation inside Cursor. Zero authentication, no API key required.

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
- **`estimate_finetune_cost`**: Estimates VRAM, runtime, and total cloud cost for LoRA, QLoRA, and full fine-tuning runs across live clouds.
- **`price_gpu_cluster`**: Prices a cluster held for weeks or months (for example 64 B200 for 3 months) at every posted cluster and commitment rate that applies to that exact size and term, shows matching capacity listed on FastGPU's brokerage desk (holders not named), and returns the desk's request form pre-filled with the order. It never files a request itself.
- **`skills/gpu-procurement/SKILL.md`**: Teaches Cursor to translate natural budgets into hard procurement limits, verify stock and quote freshness, and hand off to live provider pages only when you pick a setup.

## Other Assistants

- **Claude Code:** `/plugin install fastgpu --marketplace founden-bot/fastgpu-claude-plugin`
- **Gemini CLI:** `gemini extensions install https://github.com/founden-bot/fastgpu-gemini`
- **Live web comparison & model-to-GPU guides:** [fastgpu.co/vram-calculator](https://fastgpu.co/vram-calculator) · [fastgpu.co/best-gpu-for](https://fastgpu.co/best-gpu-for) · [fastgpu.co/ai-video-cost](https://fastgpu.co/ai-video-cost) · [fastgpu.co/docs](https://fastgpu.co/docs)

*Some of the links are from our partners. We might earn a commission if you click one.*

## License

MIT
