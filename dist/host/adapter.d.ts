/**
 * `llamacpp` provider 路由的 LlmAdapter（host 侧）。
 *
 * 契约依据 `@deepseek-ai/dsh-llm` 的 lib/types：LlmAdapter /
 * GenerateOptions / StreamChunk / LlmModelInfo …（逐一核对过 d.ts）。
 *
 * 职责：
 *  - 每次 stream() 先 await server.ensure(model) —— P0③④ 的时序保证点：
 *    “在成功调用 OpenAI 端口之前，先卸载当前模型、加载所选模型”。
 *  - 把 DSH 消息/流词汇翻译成 llama.cpp 的 OpenAI Chat Completions SSE，
 *    再把 SSE 翻译回 StreamChunk（text / reasoning / tool-call / usage /
 *    finish）。
 *  - P0①⑤⑥：模型目录即 store（非启动脚本全量）；只拥有 `llamacpp`
 *    路由，不触碰其他 provider。
 */
import { LlmAdapter, type GenerateOptions, type LlmModelInfo, type LlmProviderInfo, type LlmResolvedModelInfo, type StreamChunk } from '@deepseek-ai/dsh-llm';
import type { DiscoveredModel } from './model-store.js';
export interface LlamaCppAdapterDeps {
    cfg: () => {
        displayName: string;
        host: string;
        port: number;
        contextLength: number;
        autoContext: boolean;
        gpuLayers: number;
        strategy: string;
    };
    models: () => readonly DiscoveredModel[];
    /**
     * 读取目录前按需重扫（目录指纹变化或超过 maxAge 时重扫）。
     * 这是「models 文件夹变动未更新」的修复点：模型选择器每次取目录都会拿到最新列表。
     */
    refreshModels?: () => Promise<unknown>;
    ensure: (modelId: string) => Promise<void>;
    /**
     * 视觉输入来源（惰性取：attachments 服务可能比本插件晚挂载）。
     * 返回 undefined 时视为「取不到图片字节」，image 块降级成占位文本。
     */
    images?: () => ImageSource | undefined;
    /** 单张图读失败时的诊断回调（生产端只打日志，不中断请求）。 */
    onImageError?: (attachmentId: string, err: unknown) => void;
}
/** 重编码目标（与 AttachmentStore.readImageRequest 的 ImageRequestTarget 同形）。 */
export interface ImageTargetLike {
    width: number;
    height: number;
    maxBytes: number;
}
/** 一次请求版本的编码结果（只取需要的三家字段）。 */
export interface ImageVersionLike {
    data: Uint8Array;
    mediaType: string;
    bytes: number;
}
/** 重编码策略（像素面积 / 单张字节上限）。 */
export interface ImagePolicyLike {
    maxPixels: number;
    maxBytes: number;
}
/** 只要能读「某一版的请求字节」即可，故不绑定具体 AttachmentStore 类型。 */
export interface ImageSource {
    readImageRequest(ref: unknown, target: ImageTargetLike, signal?: AbortSignal): Promise<ImageVersionLike>;
    policy(): ImagePolicyLike;
}
export declare class LlamaCppAdapter extends LlmAdapter {
    private readonly deps;
    constructor(deps: LlamaCppAdapterDeps);
    providerInfo(provider: string): LlmProviderInfo;
    providerRetryPolicy(): undefined;
    listModels(_provider: string): Promise<readonly LlmModelInfo[]>;
    resolveModel(provider: string, model: string, _signal?: AbortSignal): Promise<LlmResolvedModelInfo>;
    /**
     * 把消息里出现的每张图（按 attachmentId 去重）读成请求版本并 base64。
     * 读失败/服务缺失时该图不进 map，翻译阶段降级成占位文本。
     */
    private prepareImages;
    stream(options: GenerateOptions): AsyncIterable<StreamChunk>;
}
