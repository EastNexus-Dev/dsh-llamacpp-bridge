/**
 * llama.cpp Bridge —— host 端入口（cordis apply）。
 *
 * 0.2.x 装载契约（0.2.0-rc.2 与 0.2.1-rc.2 实测一致，务必保持）：
 *  - 入口命名空间导出 `name` / `inject` / `apply` / **`Config`**；
 *    cordis-plugin-loader 的 `unwrapExports` 无 default 时保留命名导出命名空间，
 *    `registry.plugin(ns, config)` 读 `ns.Config` 作为配置 schema。
 *  - `Config`（schemastery）的字段决定设置页可见性与热更新能力：
 *    只有 `.volatile()` 字段会出现在「设置 → llama.cpp」并可热改。
 *  - `apply(ctx, config)` 的第二个参数是 **resolveConfig 之后的值**：
 *    volatile 字段是 `{ get(): T }`，读要 `.get()`。
 *  - 用户保存设置时 loader 走 `_commitVolatile()`：**不重跑 apply**，而是
 *    把新值写进已持有的引用并发 `loader/volatile-update` 事件 → 我们监听该
 *    事件做热更新（重扫目录 / 换传输参数时停服）。
 *
 * P0 映射：
 *  ① 后端模型切换：模型目录 = model-store（modelsDir 全量），
 *     已加载模型 = LlamaServerManager 运行态，二者分离，不依赖启动脚本。
 *  ③ 自动启动：adapter.stream() → ensure() → 未运行则启动并等待就绪。
 *  ④ 热切换：ensure() 在“请求到达 OpenAI 端口前”执行卸载→加载。
 *  ⑤ 隔离：只拥有 `llamacpp` 路由与自有命名空间，不挂钩其他 provider。
 *  ⑥ 安装即用：安装后无需手改 YAML —— host 自动发现 llama.cpp 可执行文件与
 *     模型目录（~/llama.cpp 下 build/、build/bin/、build/bin/release/ 的
 *     llama-server / llama.exe / llama-server.exe，以及 PATH），空值时作为
 *     兜底默认；浏览器端设置页（settings.section）提供图形化引导，
 *     用户保存的值写入 user 层并永远优先。
 * P1：model-store 扫描 + mmproj 配对；目录变更自动重扫，设置页保存后热生效。
 * P2：autoContext 启发式（model-store.pickContextLength）。
 */
import type { Context } from '@deepseek-ai/cordis';
import { BridgeConfig, Config } from './config.js';
/** 插件入口（与 DSH 内置 host 包同形）。 */
export declare const name = "dsh-llamacpp-bridge";
export declare const inject: string[];
export { Config };
/** 插件入口（与 DSH 内置 host 包同形；async：先做环境自动发现）。 */
export declare function apply(ctx: Context, entryConfig?: Record<string, unknown>): Promise<void>;
/** 兼容：外部若 import 完整入口 Config。 */
export { BridgeConfig };
