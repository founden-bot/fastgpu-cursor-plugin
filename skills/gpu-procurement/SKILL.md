---
name: gpu-procurement
description: "Find the cheapest cloud GPU setup that can run an AI job and keep it inside a budget before anything is rented. Sizes the job against FastGPU's live rental prices across GPU clouds, applies hard limits (maximum price per hour, maximum total for the job, maximum age of the price quote), then hands the launch to the provider's own tooling (Runpod's MCP server, SkyPilot, Hugging Face Jobs) or the provider's page. Use when the user wants to rent, launch, provision or price a GPU for training, fine-tuning or inference, asks which GPU or GPU cloud to use, asks what a GPU job will cost, sets a GPU budget, or has to put the cost of GPU work into a grant proposal. The FastGPU tools it uses only compare prices: they never rent, launch or pay for anything."
license: MIT
compatibility: "Needs network access to fastgpu.co, through the FastGPU MCP server or its public REST API."
metadata:
  author: FastGPU
  version: "1.3.0"
---

# GPU procurement

Choose the cheapest cloud GPU setup that can run a job, inside the user's budget, then hand the launch to the provider's own tooling. The FastGPU tools below supply the live prices and the sizing. They never rent, launch or pay for anything, and they have no access to anyone's cloud accounts.

## Where the data comes from

- **MCP (preferred):** the `match_workload` and `list_gpu_prices` tools of the FastGPU MCP server at `https://fastgpu.co/api/mcp` (Streamable HTTP, no account, no key).
- **REST (the same answers):** `GET https://fastgpu.co/api/v1/match` and `GET https://fastgpu.co/api/v1/gpus` take the same inputs as query parameters and return the same JSON.

Use `match_workload` for a job ("where should I run this, and what will it cost"). Use `list_gpu_prices` when the user only wants the going rate of a named GPU. Use `list_llm_serving_speeds` for hardware-timed vLLM tokens/second, TTFT, and live $/1M answer tokens across 1 to 256 concurrent users (`GET https://fastgpu.co/api/v1/serving-speeds`). Use `get_model_gpu_matrix` when comparing multiple current open-weight LLMs and video/image models side by side (`GET https://fastgpu.co/api/v1/matrix`, or `/gpu-prices.md`). Use `plan_monthly_inference` when the user wants 24/7 monthly inference or generation costs (vLLM / SGLang LLMs, ComfyUI image/video farms, Whisper audio, or embeddings) comparing flexible hourly clouds against flat-rate monthly GPU servers. Use `estimate_finetune_cost` when the job is a fine-tune and the user wants the whole run priced (how long it takes and what it costs on each GPU that can hold it).

## Steps

1. **Describe the job.** Pass the user's own words as `query`, or send a structured spec: `model` (or `params_b`, or `vram_gb`) with `task`, `precision`, `gpu_count` or `min_gpu_memory_gb` when the user states them. Send `region` only for a stated data-residency need. Send `spot` as `true` only when the user accepts capacity that can be interrupted.
2. **Turn the budget into limits.** Send them as parameters, never inside `query` (a budget written in `query` is only a preference there):
   - a maximum price per hour is `budget_usd_hr`;
   - a maximum total for the job is `max_total_usd` together with `duration_hours` (ask how long the job will run if the user has not said);
   - how fresh the price must be is `max_quote_age_minutes`. When the user states none, send `60`.
3. **Call `match_workload`** once with the job and the limits.
4. **Check the answer before you use it.**
   - `error` is present: the request was not valid. Fix the argument it names and call again.
   - `limits` must echo every limit you sent. If `limits` is missing, or shows `null` for a limit you sent, that limit was not applied: drop the rows that break it yourself (compare `effective_usd_hr`, `estimated_total_usd` and `quote_age_seconds`) and tell the user you did.
   - `stale` is `true`: the whole price feed is old. Say so, and do not hand off to a launch.
   - `count` is `0`: read `note`. When the limits left nothing, `limits.nearest_excluded` is the cheapest setup that can still run the job and `breaks` names the limits it breaks. Tell the user what it would take. Never relax a limit on your own.
5. **Choose on price and the user's needs.** Among `matches`, recommend the lowest `estimated_total_usd` (the lowest `effective_usd_hr` when no duration was sent). The list arrives ordered by `score`, which also weighs reliability and availability, so the first row is not always the cheapest. Use `reliability` and `offer_type` to respect what the user said about interruptions: `Community` and `Spot` capacity can be reclaimed or vanish.
6. **Show the plan and wait for a clear yes.** State, from the chosen row only: `gpu_count` x `gpu` on `provider_label`; `effective_usd_hr` per hour; when a duration was sent, `estimated_total_usd` as `effective_usd_hr` times `billed_hours` (a `billing_increment` of `per-hour` bills whole hours, so a short job costs a full hour); how old the quote is (`quote_age_seconds`, fetched at `fetched_at`); and `page_url` as the source the user can open. Say that the total is GPU rental only: storage, data transfer, and CPU or memory a provider bills separately are not in it.
7. **Hand off, only after the yes.** Call `match_workload` again with the same arguments immediately before the launch and use the new answer: if the chosen setup is gone or now breaks a limit, stop and tell the user. Then use the provider's own tooling from the table below when the user already has it connected, and otherwise give the user `rent_url`, which opens the chosen offer on the provider's own site (and `page_url` if they want to see every offer first). Carry the limits into the launch where the tool allows it (an idle shutdown, a job timeout), and confirm what was launched and how to stop it.

## Inputs of `match_workload`

| Input | Type or values | Meaning |
| :- | :- | :- |
| `query` | string | Plain-language job, e.g. "cheapest to serve Llama 3 70B", "2x H100 for fine-tuning" or "a GPU with 80GB of memory". Provide this OR a structured spec below. |
| `model` | string | Open model name to size against, e.g. "Llama 3 70B", "Qwen 72B", "Mixtral". |
| `params_b` | number | Model size in billions of parameters when no exact model is named. |
| `weights_gb` | number | Measured size of the weights as stored, in GB: the file you will load (for example a GGUF Q4_K_M build, which holds more bits per parameter than its nominal 4). Replaces parameters times bytes per parameter in the memory estimate. Used for a model sized by its parameter count; the answer's workload.weights_gb is null when it was not (an image or speech model sized as a whole pipeline). |
| `vram_gb` | integer | Rough VRAM the job needs, in GB, if you already know it. |
| `task` | `inference`, `finetune-lora`, `finetune-full`, `generate`, `transcribe`, `embed` | What the job does. |
| `precision` | `fp16`, `int8`, `int4` | Numeric precision to size the model at. |
| `gpu_count` | integer | Exact positive GPU count. Overrides a count in query text. Returns no matches if no supported configuration fits; omit for automatic sizing. |
| `min_gpu_memory_gb` | integer | Memory each GPU card must have, in GB (e.g. 80 for 80GB-class cards such as the H100 or A100 80GB). Smaller cards are never returned. On its own it lists every card that size, cheapest first. |
| `budget_usd_hr` | number | Hard limit on the hourly price of the whole configuration, in USD. Configurations above it are not returned. |
| `duration_hours` | number | How long the job will run, in hours (fractions are fine). When sent, each match carries billed_hours and estimated_total_usd. |
| `max_total_usd` | number | Hard limit on estimated_total_usd, the GPU rental cost of the whole job, in USD. Needs duration_hours. Configurations above it are not returned. |
| `max_quote_age_minutes` | number | Hard limit on how old a price quote may be, in minutes. Configurations whose price was fetched from the provider longer ago are not returned. |
| `region` | `US`, `EU`, `ASIA` | Restrict to a data-residency region. |
| `spot` | `true`, `false` | Set true to include interruptible spot capacity for a cheaper rate. |
| `reserved` | `true`, `false` | Set true to include reserved / committed-term capacity for a lower rate. |
| `signup_credit` | `true`, `false` | Set true to also get new_account_credit_match: the lowest-priced configuration that can run this job at a provider that gives new accounts a credit (confirmed on the provider's own page within 48 hours). It is returned beside matches and never changes them. |
| `rent_now` | `true`, `false` | Set true for a separate list of rental options across all matches within your limits. Each must fit the whole job, have advertised stock and a quote no older than 45 minutes. Spot and reserved offers are excluded. Use budget_usd_hr to cap the hourly rate and duration_hours to price the job. The original matches stay in the response. A rent_now response is never cached. |
| `order` | `price`, `recommended` | price (the default) ranks on price and fit alone. recommended returns FastGPU's own order, as fastgpu.co shows its Rent links, where a partner provider can rank higher (how: fastgpu.co/methodology). |
| `concurrency` | integer | For a serving or fine-tuning job: requests (or sequences) processed at once, 1 to 2048 (default 1). Sizes the KV cache, and for serving the tokens_per_sec and usd_per_million_tokens estimate: more requests at once share each step's weight reads. |
| `context_tokens` | integer | Tokens of context each request holds, prompt and output together, 512 to 1000000 (default 4096). Sizes the KV cache and the per-token estimate. |
| `active_params_b` | number | For a mixture-of-experts model: the parameters it runs per generated token, in billions (Qwen3-30B-A3B runs about 3). Used for tokens_per_sec and usd_per_million_tokens; the memory estimate still holds every expert. Omit it to use FastGPU's figure for a model it knows, or what the Hugging Face repo's own config.json states (workload.active_params_source says which). |
| `engram_placement` | `gpu`, `host` | For a model with Engram memory tables (DeepSeek-V4.1): gpu (default) holds them in GPU memory; host keeps them in the machine's RAM, as SGLang's --engram-config '{"placement":"cpu"}' does, so vram_required_gb leaves them out and workload.engram_gb is the RAM the machine needs for them. A token reads only a few of their rows, so the per-token estimate is the same either way. |

## A named GPU and its minimum rental cost

For a price check, call `list_gpu_prices`. Use `gpu` for the requested card or family. Keep variants separate. Optional `vendor` and `tier` filters narrow the catalog.
For example, a single H100 SXM with recently reported capacity takes `{"gpu":"h100-sxm","single_gpu":"true","in_stock":"true"}`. Set the stock constraint only when requested. Use these filters if the tool advertises them.
Read `gpus` for the exact model. Check `cheapest_min_gpu_count` before quoting `cheapest_usd_hr`. If multiple GPUs are required, multiply the displayed per-GPU rate by the minimum count and show the hourly machine cost (`cheapest_instance_usd_hr`). Include `cheapest_billed_separately`, `cheapest_provider`, `cheapest_checked_at` or `updated_at`, and the source `page_url`.
For a single GPU, require a minimum count of one. If a listing is sold out, stale, or cannot confirm a required constraint, tell the user what is missing. Where offered, quote `other_offer` separately with its own price, minimum and `rent_url`. Use the link from the chosen row when the user asks where to rent. Do not mix the cheapest rate with another provider's link.

## What the answer contains

- `workload`: how the job was understood. Read `interpretation` back to the user, and check `vram_required_gb`. When `identified` is `false` the model name was not recognised: ask the user for the model size instead of trusting the sizing.
- `matches`: up to eight setups that can run the job and pass every limit, each with `reason` (why it fits).
- `limits`: the limits that were applied, `excluded` (how many setups each limit left out) and `nearest_excluded`.
- `as_of`: when the answer was computed. `updated_at`: when the price feed was last refreshed.
- `hero`: when a hyperscaler can run the same job, `hyperscaler_ceiling` names it and `savings_pct` says how much cheaper the first match is.

Quote prices only from these fields, and give `page_url` with every price you quote so the user can verify it.

## A cluster for weeks or months

When the user needs many data-center GPUs held for a term (for example 64 B200 for 3 months, or a multi-node training cluster) rather than one setup rented by the hour, call `price_gpu_cluster` with `gpu`, `gpus` and `days`, and `region` when the user states where it must run. The REST twin is `GET https://fastgpu.co/api/v1/cluster-quote`.
- `posted.options` are the posted cluster and commitment rates that apply to that exact size and term, cheapest whole order first: quote `total_usd` with its `usd_per_gpu_hr` and `term`, and say whether it is `self-serve` or by request (`buy`).
- `desk.capacity_that_fits` is capacity listed on FastGPU's brokerage desk that could serve the order (its `location`, when it is `available` and the `terms` its holder takes). Holders are not named until the user asks to be introduced.
- When the user wants quotes, give `desk.request_url`: the desk's request form pre-filled with the order. Filing it is free for the buyer, and the user files it themselves (the form asks for their own details and confirmation). Never file it for them.
- Give `page_url` as the source of every rate.

## A figure for a proposal or a budget

When somebody else has to approve the money (a grant proposal, a lab's yearly budget), a live price is the wrong figure: it has moved by the time a reviewer checks it. Save an estimate instead, with `POST https://fastgpu.co/api/v1/estimates` (JSON body, no key). Its rate is the median of the last 30 days, and its page keeps the same figures at the same address.
- Send `title` and `lines`, each line `{ label, gpu, gpus, hours, runs, year, note }`: `hours` is the clock time of one run, `note` says where the hours come from. `allowance_pct` (0, 10 or 20) covers failed runs, `currency` adds a second total.
- Take the GPUs, hours and runs from the user. Name every one you worked out yourself in that line's `assumed` (`gpu`, `gpus`, `hours`, `runs`): the page then says so.
- Show the user the title and lines and get a yes before you save: anyone who has the address can read the page, so names and anything confidential stay out.
- Give the user `total_usd`, `url`, the ready `justification` paragraph and the `citation`, and `remove_url` as their private link to take their own words off the page. Say what `not_included` names.

## Handing off

Each provider launches through its own tooling, on the user's own account. Documented by the vendors as follows (checked 2026-12-25):

| Tooling | Use it when | What it is | Vendor documentation |
| :- | :- | :- | :- |
| Runpod MCP server | `provider` is `runpod` | Runpod's official MCP server manages Pods and endpoints in the user's own Runpod account. Hosted at `https://mcp.runpod.io/` (Streamable HTTP, the user signs in with Runpod), or the local package `@runpod/mcp-server` with the user's API key. | https://docs.runpod.io/get-started/mcp-servers |
| SkyPilot | a `provider` in the SkyPilot table below | SkyPilot's official agent skill and `sky` CLI launch on the user's own cloud accounts. `sky check` lists the clouds enabled on the machine; `sky launch --infra <cloud> --gpus <GPU>:<count>` launches, `--dryrun` shows the plan without launching, `-i <minutes> --down` tears the cluster down when it goes idle. | https://docs.skypilot.ai/en/latest/getting-started/skill.html |
| Hugging Face Jobs | none: Hugging Face is not a provider in FastGPU's price feed | The official `hf jobs` CLI runs a job on Hugging Face hardware billed to the user's Hugging Face account. `hf jobs hardware` lists the flavors with their current prices; `hf jobs run --flavor <flavor> --timeout <duration> <image> <command>` starts one. Offer it only when the user already works on the Hub, and compare its listed price with the FastGPU match before recommending it. | https://huggingface.co/docs/huggingface_hub/guides/jobs |
| The provider's page | any other `provider`, or the user has no tooling connected | `rent_url` opens the chosen offer on the provider's own site; `page_url` opens the GPU's live price page with every offer. | the `rent_url` of the chosen row |

SkyPilot's name for each provider it can launch on (the pip extra, `skypilot[<name>]`; source https://docs.skypilot.ai/en/latest/getting-started/installation.html, checked 2026-12-25). Confirm with `sky check` which of them the user has enabled:

| `provider` | SkyPilot cloud |
| :- | :- |
| `aws` | `aws` |
| `gcp` | `gcp` |
| `azure` | `azure` |
| `oci` | `oci` |
| `lambdalabs` | `lambda` |
| `runpod` | `runpod` |
| `vast` | `vast` |
| `nebius` | `nebius` |
| `coreweave` | `coreweave` |
| `paperspace` | `paperspace` |
| `fluidstack` | `fluidstack` |
| `cudo` | `cudo` |
| `modal` | `modal` |

Use tooling the user already has connected. If none is connected, do not install or configure anything on your own: give the user `page_url` and the vendor documentation link, and let them decide.

## Never

- Never say or imply that the FastGPU tools rent, reserve, launch or pay for a GPU.
- Never call a tool that creates a billable resource before the user has said yes to the plan in step 6.
- Never go above a limit, round a price down, or state a price that is not in the answer.
- Never treat an old quote as current: a price is a quote for the moment in `fetched_at`.
- Never choose a provider for any reason but price and the user's needs.
