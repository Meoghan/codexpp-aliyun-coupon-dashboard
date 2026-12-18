import crypto from "node:crypto";

export class AliyunApiError extends Error {
  constructor(message, options = {}) {
    super(message);
    this.name = "AliyunApiError";
    this.status = options.status;
    this.code = options.code;
    this.requestId = options.requestId;
    this.detail = options.detail;
  }
}

function percentEncode(value) {
  return encodeURIComponent(String(value))
    .replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`)
    .replace(/%7E/g, "~");
}

function rfc3339Now() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
}

async function fetchJson(url, options, timeoutMs) {
  let response;
  try {
    response = await fetch(url, {
      ...options,
      signal: AbortSignal.timeout(timeoutMs)
    });
  } catch (error) {
    throw new AliyunApiError(`请求阿里云接口失败：${error.message}`);
  }

  const text = await response.text();
  let body;
  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    body = { raw: text.slice(0, 1000) };
  }

  if (!response.ok) {
    throw new AliyunApiError(
      body.Message || body.message || `阿里云接口返回 HTTP ${response.status}`,
      {
        status: response.status,
        code: body.Code || body.code,
        requestId: body.RequestId || body.requestId,
        detail: body
      }
    );
  }

  return body;
}

function assertRpcSuccess(body, action) {
  if (body.Success === false || (body.Code && body.Code !== "200" && body.Code !== "Success")) {
    throw new AliyunApiError(body.Message || `${action} 调用失败`, {
      code: body.Code,
      requestId: body.RequestId,
      detail: body
    });
  }
  return body;
}

export async function rpcRequest(config, host, action, version, params = {}) {
  const common = {
    Action: action,
    Format: "JSON",
    Version: version,
    AccessKeyId: config.accessKeyId,
    SignatureMethod: "HMAC-SHA1",
    SignatureNonce: crypto.randomUUID(),
    SignatureVersion: "1.0",
    Timestamp: rfc3339Now(),
    ...params
  };

  const canonicalQuery = Object.keys(common)
    .sort()
    .map((key) => `${percentEncode(key)}=${percentEncode(common[key])}`)
    .join("&");

  const stringToSign = `GET&${percentEncode("/")}&${percentEncode(canonicalQuery)}`;
  const signature = crypto
    .createHmac("sha1", `${config.accessKeySecret}&`)
    .update(stringToSign)
    .digest("base64");

  const url = `https://${host}/?${canonicalQuery}&Signature=${percentEncode(signature)}`;
  const body = await fetchJson(
    url,
    {
      method: "GET",
      headers: {
        accept: "application/json",
        "user-agent": "codex-aliyun-coupon/1.0.0"
      }
    },
    config.requestTimeoutMs
  );

  return assertRpcSuccess(body, action);
}
