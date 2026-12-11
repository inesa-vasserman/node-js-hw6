
import type { IncomingMessage, ServerResponse } from "node:http";
import { Buffer } from "node:buffer";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { ServiceFailureReason } from "../services/HotelService.js";

const MAX_BODY_BYTES = 1_000_000;

export function sendJson(
    response: ServerResponse,
    statusCode: number,
    data: unknown
): void {
    response.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8"
    });

    response.end(JSON.stringify(data));
}

export function sendMethodNotAllowed(
    response: ServerResponse,
    allowed: string
): void {
    response.setHeader("Allow", allowed);

    sendJson(response, 405, {
        error: "Method Not Allowed"
    });
}

export async function sendPublicFile(
    response: ServerResponse,
    fileName: string,
    contentType: string
): Promise<void> {
    const filePath = resolve(process.cwd(), "public", fileName);
    const content = await readFile(filePath);

    response.writeHead(200, {
        "Content-Type": contentType
    });

    response.end(content);
}

export class PayloadTooLargeError extends Error {}

export function readJsonBody(
    request: IncomingMessage
): Promise<unknown> {
    return new Promise((resolve, reject) => {
        const chunks: Buffer[] = [];
        let totalBytes = 0;
        let bodyIsTooLarge = false;

        request.on("data", (chunk: Buffer) => {
            totalBytes += chunk.length;

            if (totalBytes > MAX_BODY_BYTES) {
                bodyIsTooLarge = true;
                return;
            }

            if (!bodyIsTooLarge) {
                chunks.push(chunk);
            }
        });

        request.on("end", () => {
            if (bodyIsTooLarge) {
                reject(new PayloadTooLargeError(
                    "Request body is too large"
                ));
                return;
            }

            try {
                const body = Buffer.concat(chunks).toString("utf8");
                resolve(JSON.parse(body));
            } catch {
                reject(new SyntaxError("Invalid JSON"));
            }
        });

        request.on("error", reject);
    });
}

export function isJsonContentType(
    request: IncomingMessage
): boolean {
    const contentType = request.headers["content-type"] ?? "";

    return (contentType.split(";")[0] ?? "")
        .trim()
        .toLowerCase() === "application/json";
}

export function sendServiceFailureReason(
    response: ServerResponse,
    reason: ServiceFailureReason
): void {
    switch (reason) {
        case "not-found":
            sendJson(response, 404, {
                error: "Not Found"
            });
            break;

        case "conflict":
            sendJson(response, 409, {
                error: "Conflict"
            });
            break;

        case "invalid-transition":
            sendJson(response, 409, {
                error: "Invalid transition"
            });
            break;

        case "referenced":
            sendJson(response, 409, {
                error: "Referenced"
            });
            break;
    }
}