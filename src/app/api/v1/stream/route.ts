import { getSession, unauthorizedResponse } from "@/lib/auth";
import { getRealtimeVersion, subscribeRealtime } from "@/lib/realtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const encoder = new TextEncoder();

export async function GET(request: Request): Promise<Response> {
  const session = await getSession();
  if (!session) return unauthorizedResponse();

  let cleanup: (() => void) | null = null;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      const send = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          close();
        }
      };

      const unsubscribe = subscribeRealtime(session.institutionId, (event) => {
        send(`event: refresh\ndata: ${JSON.stringify(event)}\n\n`);
      });

      const sendHeartbeat = (name: "hello" | "heartbeat") => {
        send(
          `event: ${name}\ndata: ${JSON.stringify({
            version: getRealtimeVersion(),
            serverNow: Date.now(),
          })}\n\n`,
        );
      };

      const timer = setInterval(() => sendHeartbeat("heartbeat"), 25_000);
      const close = () => {
        if (closed) return;
        closed = true;
        clearInterval(timer);
        unsubscribe();
        request.signal.removeEventListener("abort", close);
        try {
          controller.close();
        } catch {
          // Stream already closed
        }
      };
      cleanup = close;
      request.signal.addEventListener("abort", close);
      sendHeartbeat("hello");
    },
    cancel() {
      cleanup?.();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
