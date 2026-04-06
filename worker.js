import { connect } from 'cloudflare:sockets';

const uuid = "123e4567-e89b-12d3-a456-426614174000";

export default {
  async fetch(request) {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("VLESS WORKER RUNNING");
    }

    const [client, server] = Object.values(new WebSocketPair());
    handleVLESS(server);
    return new Response(null, { status: 101, webSocket: client });
  }
};

async function handleVLESS(ws) {
  ws.accept();

  ws.addEventListener("message", async (event) => {
    const data = new Uint8Array(event.data);

    // simple UUID check (basic)
    const userUUID = uuid.replace(/-/g, "");
    const incomingUUID = [...data.slice(1, 17)]
      .map(b => b.toString(16).padStart(2, "0"))
      .join("");

    if (incomingUUID !== userUUID) {
      ws.close();
      return;
    }

    try {
      // example: connect to google (can change)
      const socket = connect({ hostname: "google.com", port: 80 });

      const writer = socket.writable.getWriter();
      await writer.write(data.slice(24));

      socket.readable.pipeTo(new WritableStream({
        write(chunk) {
          ws.send(chunk);
        }
      }));
    } catch (e) {
      ws.close();
    }
  });
}