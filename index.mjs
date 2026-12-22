// Magpie plugin: 天翼 teleAI (api-maas.teleai.com.cn)
// API key auth, DNS-bypass fetch (connects to IP directly, TLS via servername).
import { request as httpsRequest } from "node:https"

const PROVIDER_ID = "teleai"
const PROVIDER_NAME = "天翼 teleAI"
const API_HOST = "api-maas.teleai.com.cn"
const API_IP = "150.223.245.6"
const API_BASE = `https://${API_HOST}/v1`

const MODELS = {
  "xing4.1-preview": {
    name: "Xing 4.1 Preview",
    limit: { context: 128000, output: 8192 },
    tool_call: true,
    reasoning: true,
    attachment: false,
    modalities: { input: ["text"], output: ["text"] },
  },
}

export const TeleaiPlugin = async (input = {}) => {
  return {
    config: async (config) => {
      config.provider ??= {}
      config.provider[PROVIDER_ID] = {
        name: PROVIDER_NAME,
        npm: "@ai-sdk/openai-compatible",
        api: API_BASE,
        models: MODELS,
      }
    },

    provider: {
      id: PROVIDER_ID,
      async models(provider) {
        return provider.models
      },
    },

    auth: {
      provider: PROVIDER_ID,

      async loader(getAuth) {
        let auth
        try {
          auth = await getAuth()
        } catch (e) {
          return {
            baseURL: API_BASE,
            apiKey: "",
            async fetch() {
              return new Response(
                JSON.stringify({ error: { message: `API Key 读取失败: ${e?.message ?? e}`, type: "api_error" } }),
                { status: 502, headers: { "Content-Type": "application/json" } },
              )
            },
          }
        }
        const apiKey = String(auth?.access ?? "").replace(/^api_key:/, "")
        if (!apiKey) {
          return {
            baseURL: API_BASE,
            apiKey: "",
            async fetch() {
              return new Response(
                JSON.stringify({ error: { message: "未设置 API Key，请先在 Magpie 登录", type: "authentication_error" } }),
                { status: 401, headers: { "Content-Type": "application/json" } },
              )
            },
          }
        }

        return {
          baseURL: API_BASE,
          apiKey,
          async fetch(input, init = {}) {
            const req = input instanceof Request ? input : null
            const url = req ? new URL(req.url) : new URL(String(input))
            const bodyText = init?.body ?? (req ? await req.clone().text() : undefined)
            const headers = new Headers(init?.headers ?? req?.headers)
            headers.set("Authorization", `Bearer ${apiKey}`)
            headers.set("Content-Type", "application/json")
            headers.delete("x-api-key")
            headers.delete("content-length")

            return new Promise((resolve, reject) => {
              const options = {
                hostname: API_IP,
                port: 443,
                servername: API_HOST,
                path: url.pathname + url.search,
                method: init?.method ?? req?.method ?? "POST",
                headers: Object.fromEntries(headers.entries()),
              }
              const reqObj = httpsRequest(options, (res) => {
                const chunks = []
                res.on("data", (chunk) => chunks.push(chunk))
                res.on("end", () => {
                  resolve(new Response(Buffer.concat(chunks), {
                    status: res.statusCode,
                    headers: new Headers(res.headers),
                  }))
                })
              })
              reqObj.on("error", reject)
              if (bodyText) reqObj.write(bodyText)
              reqObj.end()
            })
          },
        }
      },

      methods: [
        {
          type: "oauth",
          label: "API Key 登录",
          authorize: async () => ({
            url: "",
            instructions: "粘贴你的 teleAI API Key（sk- 开头）：",
            method: "code",
            async callback(input) {
              const key = String(input ?? "").trim()
              if (!key.startsWith("sk-")) {
                return { type: "failed", error: "API Key 格式不正确，应以 sk- 开头" }
              }
              return {
                type: "success",
                access: "api_key:" + key,
                refresh: "",
                expires: 0,
                source: "manual",
                accountId: PROVIDER_NAME,
                name: "",
              }
            },
          }),
        },
      ],
    },
  }
}

export default TeleaiPlugin
