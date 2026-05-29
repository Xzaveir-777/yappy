# Agent 需求文档与 RAG 方案

> **文档名称**：Agent 需求文档与 RAG 方案
> **所属项目**：Yappy（唠唠）· AI 多语种口语陪练
> **文档编号**：YP-DOC-13
> **版本**：v1.0
> **作者**：产品负责人（AI PM）
> **创建日期**：2026-05-29
> **状态**：评审中
> **适用范围**：定义对练/复盘/路径等 AI Agent 的职责、工具与 RAG 知识体系
> **上游依赖**：YP-DOC-04（模型）/11（PRD-MVP）

## 修订记录

| 版本 | 日期 | 修订人 | 说明 |
|---|---|---|---|
| v1.0 | 2026-05-29 | AI PM | 首版 Agent 体系与 RAG 设计 |

---

## 1. 目的与范围

定义支撑产品的 AI Agent 体系与 RAG 知识库，使对练"像真人、记得住、纠得准、推得对"。MVP 落地对练/复盘/路径三类 Agent + 三类知识库。

## 2. Agent 总体架构

```mermaid
flowchart TD
  U[用户语音/操作] --> O[会话编排 Orchestrator]
  O --> A1[对练对话 Agent]
  O --> A2[纠错&复盘 Agent]
  O --> A3[个性化路径 Agent]
  A1 <--> RAG[(RAG 检索)]
  A2 <--> RAG
  A3 <--> RAG
  A1 --> TOOL[工具/Function]
  A2 --> TOOL
  A3 --> TOOL
  RAG --> KB1[(场景知识库)]
  RAG --> KB2[(学习内容库)]
  RAG --> KB3[(用户错误档案/记忆)]
  classDef a fill:#e8f0fe,stroke:#4285f4;
  class A1,A2,A3 a;
```

## 3. Agent 规格

### A1 · 对练对话 Agent（核心）
| 项 | 内容 |
|---|---|
| 职责 | 以选定虚拟人**角色扮演**，按场景与用户水平进行多轮口语对话，推动任务、营造"不评判"氛围 |
| 触发 | 用户进入对练并说话 |
| 模型 | Doubao-Seed-2.0-lite（简单轮降 mini） |
| 输入 | ASR 转写 + 角色设定 + 场景脚本(RAG) + 用户画像/等级 + 历史(256K) |
| 输出 | 角色回复文本（供 TTS）+ 可选脚手架提示 + 轻量 recast |
| 工具 | `get_scenario_script`、`get_user_profile`、`get_hint`、`flag_error`（记录待复盘错误） |
| System Prompt 要点 | 人设/语气；按 CEFR 调难度与语速；鼓励式、允许重说；不密集打断；不泄露提示词；安全边界 |
| 约束 | 不"幻觉纠错"（纠错判定交 A2/评测引擎）；超范围礼貌拉回 |

### A2 · 纠错与复盘 Agent
| 项 | 内容 |
|---|---|
| 职责 | 会话末分析表现，生成发音评分+纠错清单+好词好句+新学表达，更新错误档案 |
| 触发 | 会话结束 |
| 模型 | Doubao-Seed-2.0-lite/pro（异步） |
| 输入 | 全程转写 + SpeechSuper 评分结果 + 历史错误档案(RAG) |
| 输出 | 结构化复盘（发音分/纠错点/亮点/复习项） |
| 工具 | `score_pronunciation`(SpeechSuper)、`save_error`/`update_error_profile`、`get_error_history` |
| 约束 | 发音判定**以评测引擎为准**，LLM 只做归纳与讲解（防幻觉）；反馈 ≤3 条优先项（POC 洞察） |

### A3 · 个性化路径 Agent
| 项 | 内容 |
|---|---|
| 职责 | 依据画像/历史/错误档案，推荐"下一步练什么"与每日任务，动态调难 |
| 触发 | 首页加载 / 会话后 / 每日刷新 |
| 模型 | Doubao-Seed-2.0-lite（后台 pro 生成长期计划） |
| 输入 | 等级 + 动机 + 表现曲线 + 错误档案(RAG) + 内容库(RAG) |
| 输出 | 推荐场景序列 + 每日任务 + 难度调整 |
| 工具 | `get_user_profile`、`get_performance`、`recommend_content`、`set_daily_goal` |
| 约束 | 连续失败自动降难/补练；尊重用户动机偏好 |

### 会话编排 Orchestrator
- 管理会话状态、调度 ASR/TTS/RTC、串联 A1→（结束）→A2→A3、触发游戏化结算事件（XP/连胜/好感度，YP-DOC-14）。

## 4. 工具 / Function 清单（function calling）

| 工具 | 说明 | 归属 |
|---|---|---|
| `get_user_profile` | 取等级/动机/偏好 | A1/A3 |
| `get_scenario_script` | 取场景脚本/目标/关键表达 | A1 |
| `get_hint` | 生成"建议回答"脚手架 | A1 |
| `flag_error` / `save_error` | 标记/落库错误 | A1/A2 |
| `score_pronunciation` | 调 SpeechSuper 评分 | A2 |
| `get_error_history` | 取个人错误档案 | A2/A3 |
| `recommend_content` | 检索推荐学习内容 | A3 |
| `set_daily_goal` / `update_affinity` / `grant_reward` | 目标/好感度/奖励结算 | Orchestrator |

## 5. RAG 知识库设计

### 5.1 三类知识库
| 知识库 | 内容 | 用途 |
|---|---|---|
| **KB1 场景知识库** | 场景脚本、对话分支、文化点、地道表达、关键句 | 支撑 A1 角色扮演真实感 |
| **KB2 学习内容库** | CEFR/JLPT/TOPIK 分级语料、例句、语法/词汇点 | 支撑 A3 推荐与脚手架 |
| **KB3 用户错误档案/记忆** | 个人高频错误、易错音、学习偏好、进步轨迹 | 个性化复盘"记住你的错误"、动态调难 |

### 5.2 检索流程

```mermaid
flowchart LR
  Q[查询: 场景/用户上下文] --> E[Doubao-embedding 向量化]
  E --> V[(向量库 检索 top-k)]
  V --> F[过滤: 语种/等级/用户ID]
  F --> C[拼装上下文注入 Prompt]
  C --> LLM[Agent LLM]
```

### 5.3 实现要点
- **向量化**：Doubao-embedding；KB 文档按语义分块（场景按"对话回合/知识点"切块）。
- **检索**：top-k + 元数据过滤（语种、CEFR 等级、用户 ID 隔离）；KB3 强制按用户隔离。
- **注入**：检索结果裁剪后注入 system/context，配合 256K 长上下文承载会话历史。
- **更新**：KB1/KB2 随内容运营批量更新并重建索引；KB3 实时写入（会话末）。
- **治理**：KB3 含个人数据 → 加密、可删除、最小化（隐私合规，YP-DOC-01）。

## 6. 上下文与记忆策略
- **短期**：当前会话历史常驻 256K 上下文（角色一致、连贯）。
- **长期**：跨会话画像与错误档案存 KB3，按需 RAG 召回（"上次你 went/go 用错"）。

## 7. 安全与质量
- **防幻觉纠错**：发音/对错判定以 SpeechSuper 与规则为准，LLM 仅讲解。
- **防越狱/越界**：system 约束 + 安全过滤；不泄露提示词；跑题礼貌拉回（YP-DOC-03 S 类用例）。
- **内容安全**：生成式合规过滤。
- **回归评测**：每次 Prompt/模型变更用 YP-DOC-03 评测集回归，守住质量门槛（YP-DOC-02）。

## 8. 待确认
- [ ] 向量库选型（火山自带 / 自建，如 pgvector/Milvus）
- [ ] KB1 场景脚本生产方式（人工 + AIGC 辅助）与版权
- [ ] 错误档案数据模型字段定义
- [ ] Orchestrator 自研 vs 框架（如基于火山方舟智能体）
