import { createServer } from "node:http";

const logger = {
	info: (payload: Record<string, unknown>, message: string) => {
		console.info(message, payload);
	},
};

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
		logger.info({ worker: "ai-jobs", port }, "Health server listening");
	});
}

logger.info({ worker: "ai-jobs" }, "Worker booted");
