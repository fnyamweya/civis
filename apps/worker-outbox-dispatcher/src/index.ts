import { createServer } from "node:http";
import { ConsoleLogger } from "@juris/foundation-eventing";

const logger = new ConsoleLogger();
const port = Number(process.env["PORT"] ?? "0");

if (Number.isFinite(port) && port > 0) {
	const server = createServer((req, res) => {
		if (req.url?.startsWith("/health/live") || req.url?.startsWith("/health/ready")) {
			res.writeHead(200, { "content-type": "application/json" });
			res.end(JSON.stringify({ status: "ok" }));
			return;
		}
		res.writeHead(404, { "content-type": "application/json" });
		res.end(JSON.stringify({ error: "not_found" }));
	});
	server.listen(port, () => {
		logger.info({ worker: "outbox-dispatcher", port }, "Health server listening");
	});
}

logger.info({ worker: "outbox-dispatcher" }, "Worker booted");
